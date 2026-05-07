from rest_framework import generics, status, permissions, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.http import FileResponse
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from .models import Project, ProjectFile, Category, Download
from .serializers import (ProjectListSerializer, ProjectDetailSerializer,
                           ProjectCreateSerializer, ProjectFileSerializer, CategorySerializer)

class IsStudentOrAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['student', 'admin']

class IsLecturerOrAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['lecturer', 'coordinator', 'admin']

class CategoryListView(generics.ListCreateAPIView):
    queryset         = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

class ProjectListView(generics.ListCreateAPIView):
    queryset = Project.objects.filter(status='approved').select_related(
        'supervisor', 'category').prefetch_related('authors', 'files')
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
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        if user.role in ['admin', 'lecturer', 'coordinator']:
            return Project.objects.all()
        if self.request.query_params.get('mine') == 'true':
            return Project.objects.filter(authors=user)
        return Project.objects.filter(status='approved')

    def perform_create(self, serializer):
        project = serializer.save(status='pending', submitted_at=timezone.now())
        if self.request.user.role == 'student':
            project.authors.add(self.request.user)

class ProjectDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset         = Project.objects.all()
    serializer_class = ProjectDetailSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field     = 'project_id'

    def retrieve(self, request, *args, **kwargs):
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
        project = Project.objects.get(project_id=self.kwargs['project_id'])
        file_obj = self.request.FILES.get('file')
        serializer.save(
            project=project,
            uploaded_by=self.request.user,
            original_filename=file_obj.name if file_obj else '',
            file_size=file_obj.size if file_obj else 0,
        )

class ProjectFileDownloadView(generics.RetrieveAPIView):
    queryset = ProjectFile.objects.all()
    permission_classes = [permissions.IsAuthenticated]
    lookup_url_kwarg = 'file_id'

    def get_queryset(self):
        project_id = self.kwargs.get('project_id')
        return ProjectFile.objects.filter(project__project_id=project_id)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        Download.objects.create(
            project=instance.project,
            user=request.user if request.user.is_authenticated else None,
            ip_address=request.META.get('REMOTE_ADDR'),
        )
        instance.project.download_count += 1
        instance.project.save(update_fields=['download_count'])
        return FileResponse(instance.file.open('rb'), as_attachment=True, filename=instance.original_filename)

