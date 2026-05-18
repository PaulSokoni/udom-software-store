from rest_framework import serializers
from .models import Project, ProjectFile, Category, Download, SourceCodeAccessRequest, Subscription, Payment
from accounts.serializers import UserSerializer

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model  = Category
        fields = '__all__'

class ProjectFileSerializer(serializers.ModelSerializer):
    class Meta:
        model  = ProjectFile
        fields = ['id', 'file', 'file_type', 'original_filename',
                  'file_size', 'version', 'is_final', 'uploaded_at']
        read_only_fields = ['id', 'uploaded_at', 'original_filename', 'file_size']

class ProjectListSerializer(serializers.ModelSerializer):
    authors        = UserSerializer(many=True, read_only=True)
    supervisor     = UserSerializer(read_only=True)
    category       = CategorySerializer(read_only=True)
    files_count    = serializers.SerializerMethodField()

    class Meta:
        model  = Project
        fields = ['id', 'project_id', 'title', 'abstract', 'department',
                  'academic_year', 'status', 'category', 'authors',
                  'supervisor', 'download_count', 'view_count',
                  'files_count', 'created_at']

    def get_files_count(self, obj):
        return obj.files.count()

class ProjectDetailSerializer(serializers.ModelSerializer):
    authors      = UserSerializer(many=True, read_only=True)
    supervisor   = UserSerializer(read_only=True)
    reviewed_by  = UserSerializer(read_only=True)
    category     = CategorySerializer(read_only=True)
    files        = ProjectFileSerializer(many=True, read_only=True)
    git_push_url = serializers.SerializerMethodField()

    class Meta:
        model  = Project
        fields = '__all__'
        read_only_fields = ['id', 'project_id', 'download_count', 'view_count',
                            'created_at', 'updated_at', 'gitea_repo_url']

    def get_git_push_url(self, obj):
        if not obj.gitea_repo_url:
            return None
        from .gitea_service import GiteaService
        return GiteaService().push_url(obj.gitea_repo_url)

class ProjectCreateSerializer(serializers.ModelSerializer):
    author_ids     = serializers.ListField(child=serializers.UUIDField(), write_only=True, required=False)
    supervisor_id  = serializers.UUIDField(write_only=True, required=False)
    category_id    = serializers.IntegerField(write_only=True, required=False)
    git_push_url   = serializers.SerializerMethodField()

    class Meta:
        model  = Project
        fields = ['project_id', 'status', 'title', 'abstract', 'keywords', 'department',
                  'course_code', 'academic_year', 'author_ids', 'supervisor_id', 'category_id',
                  'gitea_repo_url', 'git_push_url']
        read_only_fields = ['project_id', 'status', 'gitea_repo_url']

    def get_git_push_url(self, obj):
        if not obj.gitea_repo_url:
            return None
        from .gitea_service import GiteaService
        return GiteaService().push_url(obj.gitea_repo_url)

    def create(self, validated_data):
        author_ids    = validated_data.pop('author_ids', [])
        supervisor_id = validated_data.pop('supervisor_id', None)
        category_id   = validated_data.pop('category_id', None)
        project = Project.objects.create(**validated_data)
        if author_ids:
            from accounts.models import User
            project.authors.set(User.objects.filter(id__in=author_ids))
        if supervisor_id:
            from accounts.models import User
            try:
                project.supervisor = User.objects.get(id=supervisor_id)
                project.save()
            except User.DoesNotExist:
                pass
        if category_id:
            try:
                project.category = Category.objects.get(id=category_id)
                project.save()
            except Category.DoesNotExist:
                pass
        return project

class SourceCodeAccessRequestSerializer(serializers.ModelSerializer):
    user    = UserSerializer(read_only=True)
    project = serializers.SerializerMethodField()

    class Meta:
        model  = SourceCodeAccessRequest
        fields = ['id', 'user', 'project', 'message', 'status',
                  'requested_at', 'reviewed_by', 'reviewed_at']
        read_only_fields = ['id', 'user', 'status', 'requested_at', 'reviewed_by', 'reviewed_at']

    def get_project(self, obj):
        return {'project_id': obj.project.project_id, 'title': obj.project.title}

class SubscriptionSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model  = Subscription
        fields = ['id', 'user', 'plan', 'status', 'purpose',
                  'created_at', 'approved_by', 'approved_at', 'expires_at']
        read_only_fields = ['id', 'user', 'status', 'created_at',
                            'approved_by', 'approved_at', 'expires_at']

class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Payment
        fields = ['id', 'plan', 'amount', 'currency', 'method', 'phone',
                  'reference', 'external_ref', 'status', 'initiated_at', 'completed_at']
        read_only_fields = ['id', 'amount', 'currency', 'reference', 'external_ref',
                            'status', 'initiated_at', 'completed_at']
