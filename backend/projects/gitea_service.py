import re
import requests
from django.conf import settings


class GiteaService:
    def __init__(self):
        self.base_url = getattr(settings, 'GITEA_URL', 'http://localhost:3000').rstrip('/')
        self.token    = getattr(settings, 'GITEA_ADMIN_TOKEN', '')
        self.owner    = getattr(settings, 'GITEA_REPO_OWNER', '')

    def is_configured(self):
        return bool(self.token and self.owner)

    def _headers(self):
        return {'Authorization': f'token {self.token}', 'Content-Type': 'application/json'}

    def _repo_name(self, project_id):
        return re.sub(r'[^a-z0-9-]', '-', project_id.lower()).strip('-')

    def create_repo(self, project):
        """
        Create a private Gitea repository for the project.
        Returns the clean clone URL (no credentials), or None if unconfigured / failed.
        """
        if not self.is_configured():
            return None

        name        = self._repo_name(project.project_id)
        description = f"{project.title} | {project.department} | {project.academic_year}"

        payload = {
            'name':           name,
            'description':    description[:255],
            'private':        True,
            'auto_init':      True,
            'default_branch': 'main',
        }

        try:
            r = requests.post(
                f'{self.base_url}/api/v1/user/repos',
                json=payload,
                headers=self._headers(),
                timeout=10,
            )
            if r.status_code in (200, 201):
                return r.json().get('clone_url') or f'{self.base_url}/{self.owner}/{name}.git'
            return None
        except Exception:
            return None

    def push_url(self, clone_url):
        """
        Return the HTTP push URL with the admin token embedded so the user
        can push without an interactive password prompt.
        e.g. http://localhost:3000/paul/repo.git
          -> http://paul:TOKEN@localhost:3000/paul/repo.git
        """
        if not clone_url or not self.token or not self.owner:
            return None
        scheme = 'https://' if clone_url.startswith('https') else 'http://'
        rest   = clone_url[len(scheme):]
        return f'{scheme}{self.owner}:{self.token}@{rest}'
