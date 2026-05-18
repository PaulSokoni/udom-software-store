from django.utils import timezone
from rest_framework import generics, status, permissions, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend

from .models import StoreCategory, SoftwareApp, AppDownload, AppReview
from .serializers import (
    StoreCategorySerializer, SoftwareAppListSerializer,
    SoftwareAppDetailSerializer, SoftwareAppCreateSerializer,
    AppReviewSerializer,
)


class IsAdminUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'admin'

class IsInternalUser(permissions.BasePermission):
    """Any authenticated non-external user."""
    def has_permission(self, request, view):
        return request.user.is_authenticated and not request.user.is_external

class IsCoordinatorOrAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['coordinator', 'admin']


def _subscription_active(user):
    if not user.is_external:
        return True
    if user.subscription_status != 'active':
        return False
    if user.subscription_expires and user.subscription_expires < timezone.now():
        user.subscription_status = 'expired'
        user.save(update_fields=['subscription_status'])
        return False
    return True


class StoreCategoryListView(generics.ListAPIView):
    queryset           = StoreCategory.objects.all()
    serializer_class   = StoreCategorySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class   = None


class StoreAppListView(generics.ListCreateAPIView):
    filter_backends  = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category', 'platform', 'app_type', 'status', 'is_featured']
    search_fields    = ['name', 'short_description', 'description', 'tags']
    ordering_fields  = ['created_at', 'download_count', 'rating_avg', 'name']

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsCoordinatorOrAdmin()]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return SoftwareAppCreateSerializer
        return SoftwareAppListSerializer

    def get_queryset(self):
        qs = SoftwareApp.objects.select_related('category', 'submitted_by')
        user = self.request.user
        if user.is_authenticated and user.role in ['coordinator', 'admin']:
            return qs
        return qs.filter(status='approved')

    def perform_create(self, serializer):
        serializer.save(submitted_by=self.request.user)


class StoreAppDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset     = SoftwareApp.objects.select_related('category', 'submitted_by').prefetch_related('screenshots', 'reviews__user')
    lookup_field = 'slug'

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdminUser()]

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return SoftwareAppCreateSerializer
        return SoftwareAppDetailSerializer


class StoreAppReviewStatusView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, slug):
        try:
            app = SoftwareApp.objects.get(slug=slug)
        except SoftwareApp.DoesNotExist:
            return Response({'error': 'App not found.'}, status=status.HTTP_404_NOT_FOUND)
        new_status = request.data.get('status')
        if new_status not in ('approved', 'rejected', 'pending'):
            return Response({'error': 'Invalid status.'}, status=status.HTTP_400_BAD_REQUEST)
        app.status = new_status
        if 'is_featured' in request.data:
            app.is_featured = bool(request.data['is_featured'])
        app.save(update_fields=['status', 'is_featured', 'updated_at'])
        return Response(SoftwareAppDetailSerializer(app, context={'request': request}).data)


class AppDownloadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, slug):
        try:
            app = SoftwareApp.objects.get(slug=slug, status='approved')
        except SoftwareApp.DoesNotExist:
            return Response({'error': 'App not found.'}, status=status.HTTP_404_NOT_FOUND)

        if app.requires_subscription and not _subscription_active(request.user):
            return Response(
                {'error': 'An active subscription is required to download this app.',
                 'requires_subscription': True},
                status=status.HTTP_402_PAYMENT_REQUIRED,
            )

        _, created = AppDownload.objects.get_or_create(user=request.user, app=app)
        if created:
            SoftwareApp.objects.filter(pk=app.pk).update(download_count=app.download_count + 1)

        if app.download_file:
            download_url = request.build_absolute_uri(app.download_file.url)
            return Response({'download_url': download_url, 'external': False})
        if app.external_url:
            return Response({'download_url': app.external_url, 'external': True})
        return Response({'error': 'No download file available.'}, status=status.HTTP_404_NOT_FOUND)


class AppReviewListView(generics.ListCreateAPIView):
    serializer_class = AppReviewSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        return AppReview.objects.filter(app__slug=self.kwargs['slug']).select_related('user')

    def perform_create(self, serializer):
        app    = SoftwareApp.objects.get(slug=self.kwargs['slug'])
        serializer.save(user=self.request.user, app=app)
        reviews = AppReview.objects.filter(app=app)
        avg = sum(r.rating for r in reviews) / reviews.count()
        app.rating_avg   = round(avg, 1)
        app.review_count = reviews.count()
        app.save(update_fields=['rating_avg', 'review_count', 'updated_at'])


class StoreStatsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        approved = SoftwareApp.objects.filter(status='approved')
        return Response({
            'total_apps':      approved.count(),
            'total_downloads': sum(a.download_count for a in approved),
            'categories':      StoreCategory.objects.count(),
            'platforms':       approved.values('platform').distinct().count(),
        })
