from django.db import models
from django.conf import settings
from django.utils.crypto import get_random_string
import uuid

class Category(models.Model):
    name        = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

    class Meta:
        verbose_name_plural = 'Categories'

class Project(models.Model):
    class Status(models.TextChoices):
        DRAFT    = 'draft',    'Draft'
        PENDING  = 'pending',  'Pending Review'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'

    id            = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project_id    = models.CharField(max_length=20, unique=True, editable=False, blank=True)
    title         = models.CharField(max_length=300)
    abstract      = models.TextField()
    keywords      = models.CharField(max_length=500)
    department    = models.CharField(max_length=100)
    course_code   = models.CharField(max_length=20, blank=True)
    academic_year = models.CharField(max_length=9)
    category      = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, related_name='projects')
    authors       = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='projects_authored', blank=True)
    supervisor    = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True,
                                      related_name='projects_supervised')
    status        = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    submitted_at  = models.DateTimeField(null=True, blank=True)
    reviewed_at   = models.DateTimeField(null=True, blank=True)
    reviewed_by   = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
                                      related_name='projects_reviewed')
    review_comment = models.TextField(blank=True)
    download_count = models.IntegerField(default=0)
    view_count     = models.IntegerField(default=0)
    is_featured    = models.BooleanField(default=False)
    created_at     = models.DateTimeField(auto_now_add=True)
    updated_at     = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.project_id:
            year = self.academic_year[:4] if self.academic_year else '2025'
            self.project_id = f"UDOM-{year}-{get_random_string(6).upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"[{self.project_id}] {self.title}"

    class Meta:
        db_table = 'projects'
        ordering = ['-created_at']

class ProjectFile(models.Model):
    class FileType(models.TextChoices):
        REPORT        = 'report',        'Final Report (PDF)'
        SOURCE_CODE   = 'source_code',   'Source Code'
        DOCUMENTATION = 'documentation', 'Documentation'
        APK           = 'apk',           'APK File'
        PROPOSAL      = 'proposal',      'Proposal'
        OTHER         = 'other',         'Other'

    id                = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project           = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='files')
    file              = models.FileField(upload_to='projects/%Y/%m/')
    file_type         = models.CharField(max_length=30, choices=FileType.choices)
    original_filename = models.CharField(max_length=255)
    file_size         = models.BigIntegerField(default=0)
    version           = models.IntegerField(default=1)
    is_final          = models.BooleanField(default=False)
    uploaded_at       = models.DateTimeField(auto_now_add=True)
    uploaded_by       = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)

    def __str__(self):
        return f"{self.project.project_id} - {self.file_type}"

    class Meta:
        db_table = 'project_files'

class Download(models.Model):
    project       = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='downloads')
    user          = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    ip_address    = models.GenericIPAddressField(blank=True, null=True)
    downloaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'downloads'
