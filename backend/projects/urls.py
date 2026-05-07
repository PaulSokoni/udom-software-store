from django.urls import path
from . import views

urlpatterns = [
    path('',                                    views.ProjectListView.as_view(),      name='project-list'),
    path('categories/',                         views.CategoryListView.as_view(),     name='category-list'),
    path('<str:project_id>/',                   views.ProjectDetailView.as_view(),    name='project-detail'),
    path('<str:project_id>/review/',            views.ProjectApproveView.as_view(),   name='project-review'),
    path('<str:project_id>/files/',             views.ProjectFileUploadView.as_view(), name='project-files'),
    path('<str:project_id>/files/<uuid:file_id>/', views.ProjectFileDownloadView.as_view(), name='project-file-download'),
]
