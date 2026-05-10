from rest_framework import generics, status, permissions, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from django.http import FileResponse
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from django.conf import settings
from datetime import timedelta
from .models import Project, ProjectFile, Category, Download, SourceCodeAccessRequest, Subscription, Payment
from .serializers import (ProjectListSerializer, ProjectDetailSerializer,
                           ProjectCreateSerializer, ProjectFileSerializer, CategorySerializer,
                           SourceCodeAccessRequestSerializer, SubscriptionSerializer, PaymentSerializer)
from .payment_service import AzamPayService, generate_reference, simulate_payment_completion


class IsStudentOrAdmin(permissions.BasePermission):
    """Internal (non-external) students and admins only."""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and not request.user.is_external
            and request.user.role in ['student', 'admin']
        )

class IsLecturerOrAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['lecturer', 'coordinator', 'admin']

class IsCoordinatorOrAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['coordinator', 'admin']

class IsInternalUser(permissions.BasePermission):
    """Any authenticated user who is NOT external."""
    def has_permission(self, request, view):
        return request.user.is_authenticated and not request.user.is_external

def _has_source_code_access(user, project):
    """Internal users with explicit grant, or staff roles."""
    if user.role in ['lecturer', 'coordinator', 'admin']:
        return True
    if user.is_external:
        return False
    return SourceCodeAccessRequest.objects.filter(
        user=user, project=project, status='approved'
    ).exists()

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


class CategoryListView(generics.ListCreateAPIView):
    queryset         = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]


class PublicStatsView(APIView):
    """Public statistics shown on the home/landing page."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        from django.db.models import Sum
        from accounts.models import User as UserModel
        approved = Project.objects.filter(status='approved')
        return Response({
            'total_projects':  approved.count(),
            'total_downloads': approved.aggregate(s=Sum('download_count'))['s'] or 0,
            'total_users':     UserModel.objects.count(),
            'departments':     approved.values('department').exclude(department='').distinct().count(),
        })


class ProjectListView(generics.ListCreateAPIView):
    filter_backends  = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['department', 'academic_year', 'category', 'status']
    search_fields    = ['title', 'abstract', 'keywords', 'authors__full_name',
                        'project_id', 'course_code']
    ordering_fields  = ['created_at', 'download_count', 'view_count', 'title']

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return ProjectCreateSerializer
        return ProjectListSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsStudentOrAdmin()]
        return [permissions.AllowAny()]   # public read

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return Project.objects.filter(status='approved')
        if user.role in ['admin', 'lecturer', 'coordinator']:
            return Project.objects.all()
        if self.request.query_params.get('mine') == 'true':
            return Project.objects.filter(authors=user)
        if user.is_external and not _subscription_active(user):
            return Project.objects.none()
        return Project.objects.filter(status='approved')

    def list(self, request, *args, **kwargs):
        user = request.user
        if user.is_authenticated and user.is_external and not _subscription_active(user):
            return Response({
                'error': 'subscription_required',
                'message': 'An active subscription is required to browse projects.',
            }, status=status.HTTP_403_FORBIDDEN)
        return super().list(request, *args, **kwargs)

    def perform_create(self, serializer):
        project = serializer.save(status='pending', submitted_at=timezone.now())
        if self.request.user.role == 'student':
            project.authors.add(self.request.user)


class ProjectDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset         = Project.objects.filter(status='approved')
    serializer_class = ProjectDetailSerializer
    lookup_field     = 'project_id'

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated and user.role in ['admin', 'lecturer', 'coordinator']:
            return Project.objects.all()
        return Project.objects.filter(status='approved')

    def retrieve(self, request, *args, **kwargs):
        user = request.user
        if user.is_authenticated and user.is_external and not _subscription_active(user):
            return Response({
                'error': 'subscription_required',
                'message': 'An active subscription is required.',
            }, status=status.HTTP_403_FORBIDDEN)
        instance = self.get_object()
        instance.view_count += 1
        instance.save(update_fields=['view_count'])
        serializer = self.get_serializer(instance)
        return Response(serializer.data)


class ProjectApproveView(generics.UpdateAPIView):
    queryset   = Project.objects.all()
    permission_classes = [IsLecturerOrAdmin]
    lookup_field = 'project_id'

    def update(self, request, *args, **kwargs):
        project = self.get_object()
        action  = request.data.get('action')
        comment = request.data.get('comment', '')

        if action not in ['approve', 'reject']:
            return Response({'error': 'Action must be approve or reject.'}, status=400)

        project.status         = 'approved' if action == 'approve' else 'rejected'
        project.reviewed_at    = timezone.now()
        project.reviewed_by    = request.user
        project.review_comment = comment
        project.save()

        return Response({'status': project.status, 'message': f'Project {project.status}.'})


class ProjectFileUploadView(generics.CreateAPIView):
    serializer_class = ProjectFileSerializer
    permission_classes = [IsStudentOrAdmin]

    def perform_create(self, serializer):
        project  = Project.objects.get(project_id=self.kwargs['project_id'])
        file_obj = self.request.FILES.get('file')
        serializer.save(
            project=project,
            uploaded_by=self.request.user,
            original_filename=file_obj.name if file_obj else '',
            file_size=file_obj.size if file_obj else 0,
        )


class ProjectFileDownloadView(generics.RetrieveAPIView):
    permission_classes = [permissions.IsAuthenticated]
    lookup_url_kwarg = 'file_id'

    def get_queryset(self):
        return ProjectFile.objects.filter(project__project_id=self.kwargs['project_id'])

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        user     = request.user

        # Source code: never for external users; internal need explicit grant
        if instance.file_type == 'source_code':
            if user.is_external:
                return Response(
                    {'error': 'Source code is not available to external users.'},
                    status=status.HTTP_403_FORBIDDEN
                )
            if not _has_source_code_access(user, instance.project):
                return Response(
                    {'error': 'source_code_locked',
                     'message': 'You need permission from a lecturer or coordinator to access this source code.'},
                    status=status.HTTP_403_FORBIDDEN
                )

        # All other files: external needs active subscription
        if user.is_external and not _subscription_active(user):
            return Response(
                {'error': 'subscription_required',
                 'message': 'An active subscription is required to download files.'},
                status=status.HTTP_403_FORBIDDEN
            )

        Download.objects.create(
            project=instance.project,
            user=user,
            ip_address=request.META.get('REMOTE_ADDR'),
        )
        instance.project.download_count += 1
        instance.project.save(update_fields=['download_count'])
        return FileResponse(instance.file.open('rb'), as_attachment=True,
                            filename=instance.original_filename)


# ── Source code access requests ────────────────────────────────────────────

class SourceCodeAccessRequestView(generics.CreateAPIView):
    """Student requests source code access for a project."""
    serializer_class   = SourceCodeAccessRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def create(self, request, *args, **kwargs):
        user    = request.user
        project = Project.objects.get(project_id=kwargs['project_id'])

        if user.is_external:
            return Response({'error': 'External users cannot request source code access.'},
                            status=status.HTTP_403_FORBIDDEN)

        existing = SourceCodeAccessRequest.objects.filter(user=user, project=project).first()
        if existing:
            return Response(SourceCodeAccessRequestSerializer(existing).data,
                            status=status.HTTP_200_OK)

        req = SourceCodeAccessRequest.objects.create(
            user=user, project=project,
            message=request.data.get('message', '')
        )
        return Response(SourceCodeAccessRequestSerializer(req).data,
                        status=status.HTTP_201_CREATED)


class AccessRequestListView(generics.ListAPIView):
    """Lecturers/coordinators see all pending access requests."""
    serializer_class   = SourceCodeAccessRequestSerializer
    permission_classes = [IsLecturerOrAdmin]

    def get_queryset(self):
        qs = SourceCodeAccessRequest.objects.select_related('user', 'project')
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs.order_by('-requested_at')


class AccessRequestReviewView(generics.UpdateAPIView):
    """Lecturer/coordinator approves or rejects a source code request."""
    serializer_class   = SourceCodeAccessRequestSerializer
    permission_classes = [IsLecturerOrAdmin]
    queryset           = SourceCodeAccessRequest.objects.all()
    lookup_url_kwarg   = 'pk'

    def update(self, request, *args, **kwargs):
        req    = self.get_object()
        action = request.data.get('action')
        if action not in ['approve', 'reject']:
            return Response({'error': 'Action must be approve or reject.'}, status=400)

        req.status      = 'approved' if action == 'approve' else 'rejected'
        req.reviewed_by = request.user
        req.reviewed_at = timezone.now()
        req.save()
        return Response(SourceCodeAccessRequestSerializer(req).data)


# ── Subscriptions (external users) ─────────────────────────────────────────

class SubscriptionRequestView(generics.CreateAPIView):
    """External user requests a subscription."""
    serializer_class   = SubscriptionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def create(self, request, *args, **kwargs):
        user = request.user
        if not user.is_external:
            return Response({'error': 'Only external users need a subscription.'},
                            status=status.HTTP_400_BAD_REQUEST)

        existing = Subscription.objects.filter(user=user).first()
        if existing:
            return Response(SubscriptionSerializer(existing).data, status=status.HTTP_200_OK)

        sub = Subscription.objects.create(
            user=user,
            plan=request.data.get('plan', 'monthly'),
            purpose=request.data.get('purpose', ''),
        )
        return Response(SubscriptionSerializer(sub).data, status=status.HTTP_201_CREATED)


class SubscriptionListView(generics.ListAPIView):
    """Coordinators/admins see all subscription requests."""
    serializer_class   = SubscriptionSerializer
    permission_classes = [IsCoordinatorOrAdmin]

    def get_queryset(self):
        qs = Subscription.objects.select_related('user')
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs.order_by('-created_at')


class SubscriptionApproveView(generics.UpdateAPIView):
    """Coordinator approves or rejects a subscription."""
    serializer_class   = SubscriptionSerializer
    permission_classes = [IsCoordinatorOrAdmin]
    queryset           = Subscription.objects.all()
    lookup_url_kwarg   = 'pk'

    def update(self, request, *args, **kwargs):
        sub    = self.get_object()
        action = request.data.get('action')
        if action not in ['approve', 'reject']:
            return Response({'error': 'Action must be approve or reject.'}, status=400)

        sub.approved_by = request.user
        sub.approved_at = timezone.now()

        if action == 'approve':
            plan_days = 365 if sub.plan == 'annual' else 30
            sub.status     = 'active'
            sub.expires_at = timezone.now() + timedelta(days=plan_days)
            # Update user model too
            sub.user.subscription_status  = 'active'
            sub.user.subscription_expires = sub.expires_at
            sub.user.save(update_fields=['subscription_status', 'subscription_expires'])
        else:
            sub.status = 'rejected'

        sub.save()
        return Response(SubscriptionSerializer(sub).data)


class MySubscriptionView(generics.RetrieveAPIView):
    """Current user's subscription status."""
    serializer_class   = SubscriptionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return Subscription.objects.filter(user=self.request.user).first()

    def retrieve(self, request, *args, **kwargs):
        obj = self.get_object()
        if not obj:
            return Response({'status': 'none'})
        return Response(SubscriptionSerializer(obj).data)


class MySourceAccessView(generics.ListAPIView):
    """Current user's source code access requests."""
    serializer_class   = SourceCodeAccessRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return SourceCodeAccessRequest.objects.filter(
            user=self.request.user
        ).select_related('project').order_by('-requested_at')


# ── Payments ────────────────────────────────────────────────────────────────

def _activate_subscription(user, plan):
    """Create or update subscription to active after successful payment."""
    plan_days = 365 if plan == 'annual' else 30
    expires   = timezone.now() + timedelta(days=plan_days)
    sub, _    = Subscription.objects.get_or_create(user=user, defaults={'plan': plan})
    sub.plan       = plan
    sub.status     = 'active'
    sub.expires_at = expires
    sub.approved_at = timezone.now()
    sub.save()
    user.subscription_status  = 'active'
    user.subscription_expires = expires
    user.save(update_fields=['subscription_status', 'subscription_expires'])
    return sub


class PaymentInitiateView(APIView):
    """Initiate a mobile money or card payment for subscription."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user   = request.user
        plan   = request.data.get('plan', 'monthly')
        method = request.data.get('method')   # Mpesa | Tigopesa | Airtel | Halopesa | card
        phone  = request.data.get('phone', '').strip()

        if plan not in ('monthly', 'annual'):
            return Response({'error': 'Invalid plan.'}, status=400)
        if not method:
            return Response({'error': 'Payment method is required.'}, status=400)

        mobile_methods = ['Mpesa', 'Tigopesa', 'Airtel', 'Halopesa']
        if method in mobile_methods and not phone:
            return Response({'error': 'Phone number is required for mobile money.'}, status=400)

        amount    = getattr(settings, f'SUBSCRIPTION_PRICE_{plan.upper()}', 10000)
        reference = generate_reference()

        payment = Payment.objects.create(
            user=user, plan=plan, amount=amount,
            method=method, phone=phone, reference=reference,
        )

        svc = AzamPayService()

        if not svc.is_configured():
            # Sandbox simulation — returns pending, auto-completes in ~8 s
            payment.gateway_response = {'sandbox': True, 'message': 'Sandbox mode — auto-completing in 8s'}
            payment.save()
            simulate_payment_completion(reference, delay=8)
            return Response({
                'status':    'pending',
                'reference': reference,
                'message':   'Check your phone for the payment prompt and enter your PIN.',
                'payment':   PaymentSerializer(payment).data,
            })

        try:
            if method in mobile_methods:
                result = svc.mno_checkout(phone, amount, reference, method)
            else:
                return Response({'error': 'Card payments coming soon. Use mobile money.'}, status=400)

            payment.gateway_response = result
            success = result.get('success') or result.get('status') in ('success', 'PENDING')
            if not success:
                payment.status = Payment.Status.FAILED
                payment.save()
                return Response({
                    'error':   result.get('message', 'Payment initiation failed.'),
                    'details': result,
                }, status=400)

            payment.external_ref = result.get('transactionId', '')
            payment.save()
            return Response({
                'status':    'pending',
                'reference': reference,
                'message':   'Check your phone for a payment prompt and enter your PIN to complete.',
                'payment':   PaymentSerializer(payment).data,
            })
        except Exception as e:
            payment.status = Payment.Status.FAILED
            payment.save()
            return Response({'error': f'Gateway error: {str(e)}'}, status=502)


class PaymentStatusView(APIView):
    """Poll payment status — frontend polls until completed or failed."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, reference):
        try:
            payment = Payment.objects.get(reference=reference, user=request.user)
        except Payment.DoesNotExist:
            return Response({'error': 'Payment not found.'}, status=404)
        return Response(PaymentSerializer(payment).data)


class PaymentCallbackView(APIView):
    """Azam Pay webhook — called when payment status changes."""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        data          = request.data
        external_id   = data.get('externalId') or data.get('reference')
        trans_status  = (data.get('status') or data.get('transactionStatus') or '').lower()
        transaction_id = data.get('transactionId', '')

        if not external_id:
            return Response({'error': 'Missing externalId'}, status=400)

        try:
            payment = Payment.objects.get(reference=external_id)
        except Payment.DoesNotExist:
            return Response({'error': 'Payment not found'}, status=404)

        payment.gateway_response = data
        payment.external_ref     = transaction_id

        if trans_status in ('success', 'successful', 'completed', 'paid'):
            payment.status       = Payment.Status.COMPLETED
            payment.completed_at = timezone.now()
            sub = _activate_subscription(payment.user, payment.plan)
            payment.subscription = sub
        elif trans_status in ('failed', 'fail', 'error', 'cancelled'):
            payment.status = Payment.Status.FAILED

        payment.save()
        return Response({'message': 'Callback received.'})


class MyPaymentsView(generics.ListAPIView):
    """Current user's payment history."""
    serializer_class   = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Payment.objects.filter(user=self.request.user)
