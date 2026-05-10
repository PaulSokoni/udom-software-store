import uuid
from django.db import models
from django.utils.text import slugify
from accounts.models import User


class StoreCategory(models.Model):
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name        = models.CharField(max_length=100, unique=True)
    slug        = models.SlugField(max_length=120, unique=True, blank=True)
    description = models.TextField(blank=True)
    icon_name   = models.CharField(max_length=50, default='Package')
    color       = models.CharField(max_length=30, default='indigo')

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

    class Meta:
        db_table  = 'store_categories'
        ordering  = ['name']
        verbose_name_plural = 'Store Categories'


class SoftwareApp(models.Model):
    class Platform(models.TextChoices):
        WINDOWS = 'windows',        'Windows'
        MACOS   = 'macos',          'macOS'
        LINUX   = 'linux',          'Linux'
        ANDROID = 'android',        'Android'
        IOS     = 'ios',            'iOS'
        WEB     = 'web',            'Web Application'
        CROSS   = 'cross_platform', 'Cross Platform'
        OTHER   = 'other',          'Other'

    class AppType(models.TextChoices):
        SYSTEM  = 'system',     'System Software'
        WEB_APP = 'web_app',    'Web Application'
        MOBILE  = 'mobile_app', 'Mobile Application'
        LIBRARY = 'library',    'Library / Framework'
        TOOL    = 'tool',       'Tool & Utility'
        GAME    = 'game',       'Game'
        OTHER   = 'other',      'Other'

    class Status(models.TextChoices):
        PENDING  = 'pending',  'Pending Review'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'

    id                    = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name                  = models.CharField(max_length=200)
    slug                  = models.SlugField(max_length=220, unique=True, blank=True)
    short_description     = models.CharField(max_length=300)
    description           = models.TextField()
    category              = models.ForeignKey(StoreCategory, on_delete=models.SET_NULL, null=True, blank=True, related_name='apps')
    platform              = models.CharField(max_length=20, choices=Platform.choices, default=Platform.CROSS)
    app_type              = models.CharField(max_length=20, choices=AppType.choices, default=AppType.OTHER)
    version               = models.CharField(max_length=50, default='1.0.0')
    icon                  = models.ImageField(upload_to='store/icons/', blank=True, null=True)
    download_file         = models.FileField(upload_to='store/files/', blank=True, null=True)
    external_url          = models.URLField(blank=True)
    file_size_bytes       = models.BigIntegerField(default=0)
    status                = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    submitted_by          = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='submitted_apps')
    download_count        = models.PositiveIntegerField(default=0)
    rating_avg            = models.FloatField(default=0.0)
    review_count          = models.PositiveIntegerField(default=0)
    tags                  = models.CharField(max_length=500, blank=True)
    is_featured           = models.BooleanField(default=False)
    requires_subscription = models.BooleanField(default=True)
    created_at            = models.DateTimeField(auto_now_add=True)
    updated_at            = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)
            slug, n = base, 1
            while SoftwareApp.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f'{base}-{n}'; n += 1
            self.slug = slug
        super().save(*args, **kwargs)

    @property
    def file_size_display(self):
        b = self.file_size_bytes
        if b >= 1_073_741_824: return f'{b/1_073_741_824:.1f} GB'
        if b >= 1_048_576:     return f'{b/1_048_576:.1f} MB'
        if b >= 1_024:         return f'{b/1_024:.1f} KB'
        return f'{b} B' if b else '—'

    def __str__(self):
        return self.name

    class Meta:
        db_table = 'store_apps'
        ordering = ['-created_at']


class AppScreenshot(models.Model):
    id    = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    app   = models.ForeignKey(SoftwareApp, on_delete=models.CASCADE, related_name='screenshots')
    image = models.ImageField(upload_to='store/screenshots/')
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = 'store_screenshots'
        ordering = ['order']


class AppDownload(models.Model):
    id            = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user          = models.ForeignKey(User, on_delete=models.CASCADE, related_name='app_downloads')
    app           = models.ForeignKey(SoftwareApp, on_delete=models.CASCADE, related_name='downloads')
    downloaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table        = 'store_downloads'
        ordering        = ['-downloaded_at']
        unique_together = ('user', 'app')


class AppReview(models.Model):
    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user       = models.ForeignKey(User, on_delete=models.CASCADE, related_name='app_reviews')
    app        = models.ForeignKey(SoftwareApp, on_delete=models.CASCADE, related_name='reviews')
    rating     = models.PositiveSmallIntegerField()
    comment    = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table        = 'store_reviews'
        ordering        = ['-created_at']
        unique_together = ('user', 'app')
