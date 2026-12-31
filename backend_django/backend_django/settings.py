from pathlib import Path
from datetime import timedelta
from dotenv import load_dotenv
from decouple import config
import os

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent

# Quick-start development settings - unsuitable for production
# See https://docs.djangoproject.com/en/5.1/howto/deployment/checklist/

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = os.getenv('SECRET_KEY')

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = os.getenv('DEBUG', 'False') == 'True'

ALLOWED_HOSTS = [
    'adictosaltechno.com',
    'www.adictosaltechno.com',
    'api.adictosaltechno.com',
    'localhost',
    '127.0.0.1',
]

SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

SECURE_SSL_REDIRECT = not DEBUG  

# Cookies seguras (solo HTTPS)
SESSION_COOKIE_SECURE = not DEBUG  
CSRF_COOKIE_SECURE = not DEBUG  

SECURE_HSTS_SECONDS = 30 * 24 * 3600
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True    


# Application definition

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'noticias',
    'users',
    'redaccion',
    'seo',
    'oauth2_provider',
    'rest_framework',
    'corsheaders',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'django_filters',
    'django_countries',
    'tinymce',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'backend_django.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'backend_django.wsgi.application'


# Database
# https://docs.djangoproject.com/en/5.1/ref/settings/#databases

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': config('DB_NAME'),
        'USER': config('DB_USER'),
        'PASSWORD': config('DB_PASSWORD'),
        'HOST': config('DB_HOST'),
        'PORT': config('DB_PORT'),
    }
}

# Password validation
# https://docs.djangoproject.com/en/5.1/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]


# Internationalization
# https://docs.djangoproject.com/en/5.1/topics/i18n/

LANGUAGE_CODE = 'en-us'

TIME_ZONE = 'UTC'

USE_I18N = True

USE_TZ = True


# Static files (CSS, JavaScript, Images)
# https://docs.djangoproject.com/en/5.1/howto/static-files/

STATIC_URL = '/static/'
STATIC_ROOT = os.path.join(BASE_DIR, 'staticfiles')
STATICFILES_DIRS = [
    os.path.join(BASE_DIR, 'static'),
]

# Default primary key field type
# https://docs.djangoproject.com/en/5.1/ref/settings/#default-auto-field

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'
MEDIA_PUBLIC_BASE_URL = config('MEDIA_PUBLIC_BASE_URL', default='')

# Admin event/news forms can include rich HTML, gallery images and several inline rows.
DATA_UPLOAD_MAX_NUMBER_FIELDS = 10000
DATA_UPLOAD_MAX_NUMBER_FILES = 1000
DATA_UPLOAD_MAX_MEMORY_SIZE = 25 * 1024 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 25 * 1024 * 1024

CORS_ALLOWED_ORIGINS = [
    "https://adictosaltechno.com",
    "http://localhost",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://n8n.fucolabs.dev",
    "http://209.126.1.114:5173"
]

STATICFILES_DIRS = [Path(BASE_DIR, 'static')]

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
    'DEFAULT_THROTTLE_RATES': {
        'login': '5/min',
        'registration': '3/hour',
        'password_reset': '3/hour',
        'contact': '5/hour',
        'search': '30/min',
        'metrics': '120/min',
    },
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=60),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'AUTH_HEADER_TYPES': ('Bearer',),
}

CORS_ALLOW_HEADERS = [
    "content-type",
    "authorization",
    "x-csrftoken",
    "accept",
    "accept-encoding",
    "origin",
    "user-agent",
    "x-requested-with",
]

CORS_ALLOW_CREDENTIALS = True

CSRF_TRUSTED_ORIGINS = [
    "https://adictosaltechno.com",
    "https://www.adictosaltechno.com",
    "https://api.adictosaltechno.com",
]

TINYMCE_DEFAULT_CONFIG = {
    'height': 500,
    'width': '100%',
    'menubar': True,
    'plugins': 'advlist autolink lists link image charmap print preview anchor searchreplace visualblocks code fullscreen insertdatetime media table paste code help wordcount',
    'toolbar': 'undo redo | formatselect | bold italic backcolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | removeformat | help',
    'convert_urls': False,
    'relative_urls': False,
    'remove_script_host': False,
    'extended_valid_elements': (
        'iframe[src|width|height|frameborder|allowfullscreen|allow|loading],'
        'blockquote[class|style|cite|data-instgrm-permalink|data-instgrm-version|data-instgrm-captioned],'
        'script[async|defer|src|charset]'
    ),
    'valid_children': '+body[iframe|script|blockquote]',
    'custom_elements': '~instagram-embed',
}


if DEBUG:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            "LOCATION": "web-electro-development",
            "TIMEOUT": 60 * 15,
        }
    }
else:
    CACHES = {
        "default": {
            "BACKEND": "django_redis.cache.RedisCache",
            "LOCATION": config("REDIS_URL", default="redis://127.0.0.1:6379/1"),
            "OPTIONS": {
                "CLIENT_CLASS": "django_redis.client.DefaultClient",
                "COMPRESSOR": "django_redis.compressors.zlib.ZlibCompressor",
            },
            "TIMEOUT": 60 * 15,
        }
    }

EVOLUTION_API_URL = config("EVOLUTION_API_URL", default="")
EVOLUTION_API_TOKEN = config("EVOLUTION_API_TOKEN", default="")
ADMIN_NUMBER = config("ADMIN_NUMBER", default="")
CONTACT_NOTIFICATION_TIMEOUT = config("CONTACT_NOTIFICATION_TIMEOUT", default=5, cast=float)


EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = config("EMAIL_HOST")
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = config("EMAIL_HOST_USER")
EMAIL_HOST_PASSWORD = config("EMAIL_HOST_PASSWORD")
DEFAULT_FROM_EMAIL = 'noreply@adictosaltechno.com'


FRONTEND_URL = config('FRONTEND_URL', default='https://adictosaltechno.com')
# HTML de Vite que la app `seo` completa con los datos de cada página
FRONTEND_INDEX = BASE_DIR.parent / 'frontend' / 'dist' / 'index.html'

# Servidor MCP para administradores (app `redaccion`)
API_PUBLIC_URL = config('API_PUBLIC_URL', default='https://api.adictosaltechno.com').rstrip('/')
MCP_PUBLIC_URL = f'{API_PUBLIC_URL}/mcp'
MCP_ALLOWED_HOSTS = config('MCP_ALLOWED_HOSTS', default='api.adictosaltechno.com').split(',')
LOGIN_URL = '/admin/login/'

OAUTH2_PROVIDER = {
    'OIDC_ISS_ENDPOINT': API_PUBLIC_URL,
    'SCOPES': {'noticias': 'Leer, crear, editar y publicar noticias'},
    'DEFAULT_SCOPES': ['noticias'],
    'AUTHORIZATION_CODE_EXPIRE_SECONDS': 120,
    'ACCESS_TOKEN_EXPIRE_SECONDS': 60 * 60,
    'REFRESH_TOKEN_EXPIRE_SECONDS': 30 * 24 * 60 * 60,
    'REFRESH_TOKEN_GRACE_PERIOD_SECONDS': 60,
    'REFRESH_TOKEN_REUSE_PROTECTION': True,
    'ALLOW_LOCALHOST_LOOPBACK': True,
    'DCR_ENABLED': True,
    'DCR_REGISTRATION_PERMISSION_CLASSES': ('redaccion.acceso.PermisoRegistroClaude',),
    'OAUTH2_RESPONSE_TYPES_SUPPORTED': ['code'],
    'OAUTH2_GRANT_TYPES_SUPPORTED': ['authorization_code', 'refresh_token'],
    'OAUTH2_TOKEN_ENDPOINT_AUTH_METHODS_SUPPORTED': ['none'],
    'OAUTH2_PROTECTED_RESOURCE_IDENTIFIER': MCP_PUBLIC_URL,
    'OAUTH2_PROTECTED_RESOURCE_AUTHORIZATION_SERVERS': [API_PUBLIC_URL],
    'OAUTH2_PROTECTED_RESOURCE_NAME': 'Adictos al Techno',
    'COMPLIANT_BCP_RFC9700_IMPLICIT_GRANT': True,
    'COMPLIANT_BCP_RFC9700_PASSWORD_GRANT': True,
    'COMPLIANT_BCP_RFC9700_PKCE_METHOD': True,
    'COMPLIANT_BCP_RFC9700_ACCESS_TOKEN_TRANSPORT': True,
    'COMPLIANT_BCP_RFC9700_AUTHZ_RESPONSE_ISS': True,
    'COMPLIANT_BCP_RFC9700_TOKEN_STORAGE': True,
}
