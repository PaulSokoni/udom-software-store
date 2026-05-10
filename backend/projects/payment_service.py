import requests
import uuid as uuid_lib
import threading
from django.conf import settings


class AzamPayService:
    """Azam Pay payment gateway — sandbox & production."""

    AUTH_URL = 'https://authenticator.azampay.co.tz/AppRegistration/GenerateToken'
    MNO_URL  = 'https://sandbox.azampay.co.tz/azampay/mno/checkout'
    MNO_PROD = 'https://prod.azampay.co.tz/azampay/mno/checkout'

    def __init__(self):
        self.app_name      = getattr(settings, 'AZAMPAY_APP_NAME', '')
        self.client_id     = getattr(settings, 'AZAMPAY_CLIENT_ID', '')
        self.client_secret = getattr(settings, 'AZAMPAY_CLIENT_SECRET', '')
        self.env           = getattr(settings, 'AZAMPAY_ENV', 'sandbox')

    def _mno_url(self):
        return self.MNO_PROD if self.env == 'production' else self.MNO_URL

    def _get_token(self):
        resp = requests.post(self.AUTH_URL, json={
            'appName':      self.app_name,
            'clientId':     self.client_id,
            'clientSecret': self.client_secret,
            'type':         'business',
        }, timeout=15)
        resp.raise_for_status()
        return resp.json()['data']['accessToken']

    def mno_checkout(self, phone, amount, reference, provider):
        """Initiate MNO push (M-Pesa, Tigo, Airtel, Halopesa)."""
        token = self._get_token()
        resp  = requests.post(self._mno_url(), headers={
            'Authorization': f'Bearer {token}',
            'Content-Type':  'application/json',
        }, json={
            'accountNumber': phone,
            'amount':        str(int(amount)),
            'currency':      'TZS',
            'externalId':    reference,
            'provider':      provider,
        }, timeout=30)
        return resp.json()

    def is_configured(self):
        return bool(self.app_name and self.client_id and self.client_secret)


def generate_reference():
    return f"UDOM-{uuid_lib.uuid4().hex[:12].upper()}"


def simulate_payment_completion(reference, delay=8):
    """
    Sandbox helper — auto-completes a pending payment after `delay` seconds.
    Mimics the Azam Pay webhook callback so the full flow works without
    real credentials.  Replace with real credentials to disable this.
    """
    def _complete():
        # Import here to avoid circular imports at module load time
        from .models import Payment, Subscription
        from django.utils import timezone
        from datetime import timedelta
        try:
            payment = Payment.objects.get(reference=reference, status='pending')
            plan_days = 365 if payment.plan == 'annual' else 30
            expires   = timezone.now() + timedelta(days=plan_days)

            sub, _ = Subscription.objects.get_or_create(
                user=payment.user, defaults={'plan': payment.plan}
            )
            sub.plan       = payment.plan
            sub.status     = 'active'
            sub.expires_at = expires
            sub.approved_at = timezone.now()
            sub.save()

            payment.status           = Payment.Status.COMPLETED
            payment.completed_at     = timezone.now()
            payment.subscription     = sub
            payment.external_ref     = f"SANDBOX-{payment.reference}"
            payment.gateway_response = {'sandbox': True, 'auto_completed': True}
            payment.save()

            user = payment.user
            user.subscription_status  = 'active'
            user.subscription_expires = expires
            user.save(update_fields=['subscription_status', 'subscription_expires'])
        except Payment.DoesNotExist:
            pass   # already completed or cancelled
        except Exception:
            pass   # never crash the thread

    t = threading.Timer(delay, _complete)
    t.daemon = True
    t.start()
