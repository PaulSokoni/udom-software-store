from django.db import models
from django.conf import settings
import uuid

class Notification(models.Model):
    class NotifType(models.TextChoices):
        UPLOAD   = 'upload',   'Project Uploaded'
        APPROVED = 'approved', 'Project Approved'
        REJECTED = 'rejected', 'Project Rejected'
        COMMENT  = 'comment',  'New Comment'
        REVIEW   = 'review',   'Review Request'
        SYSTEM   = 'system',   'System Notice'

    id                 = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recipient          = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='notifications')
    notif_type         = models.CharField(max_length=20, choices=NotifType.choices)
    title              = models.CharField(max_length=200)
    message            = models.TextField()
    is_read            = models.BooleanField(default=False)
    related_project_id = models.CharField(max_length=50, blank=True)
    created_at         = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']
