# Instagram Automation API Server

Backend API server untuk melindungi logika penting dari Instagram Automation Extension. Dengan memindahkan logika ke server-side, kode tidak bisa di-deobfuscate karena tidak ada di client-side.

## 🔒 Fitur Keamanan

- **Server-side Logic**: Semua algoritma penting ada di server
- **JWT Authentication**: Token-based authentication untuk setiap request
- **License Validation**: Validasi license key di setiap request
- **Rate Limiting**: Mencegah abuse dan spam
- **Encryption**: Data sensitif di-encrypt
- **Fingerprint Verification**: Validasi device fingerprint
- **CORS Protection**: Hanya extension yang authorized bisa akses

## 📋 Prasyarat

- Node.js 16+ 
- npm atau yarn
- Domain/VPS untuk hosting
- SSL Certificate (untuk HTTPS)

## 🚀 Instalasi

### 1. Install Dependencies

```bash
cd backend-api
npm install
```

### 2. Konfigurasi Environment

Copy `.env.example` ke `.env` dan edit:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Server Configuration
PORT=3000
NODE_ENV=production

# Security Keys (WAJIB DIGANTI!)
API_SECRET_KEY=your-super-secret-key-min-32-characters-long
JWT_SECRET=your-jwt-secret-key-min-32-characters
ENCRYPTION_KEY=your-32-character-encryption-key

# License API Configuration
LICENSE_API_URL=https://accstorage.com/license-api2

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Allowed Origins (Extension ID)
ALLOWED_ORIGINS=chrome-extension://your-extension-id-here

# Instagram API Configuration
IG_APP_ID=936619743392459
```

### 3. Generate Security Keys

Gunakan command ini untuk generate random keys:

```bash
# Linux/Mac
openssl rand -base64 32

# Windows (PowerShell)
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))

# Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## 🏃 Menjalankan Server

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

## 🌐 Deployment Options

### Option 1: VPS (Recommended)

**Providers:**
- DigitalOcean ($5-10/month)
- Linode ($5-10/month)
- Vultr ($5-10/month)
- AWS Lightsail ($3.50-10/month)

**Setup Steps:**

1. **Buat VPS Ubuntu 22.04**

2. **Install Node.js:**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

3. **Install PM2 (Process Manager):**
```bash
sudo npm install -g pm2
```

4. **Clone & Setup Project:**
```bash
git clone your-repo-url
cd backend-api
npm install
cp .env.example .env
nano .env  # Edit configuration
```

5. **Start dengan PM2:**
```bash
pm2 start server.js --name instagram-api
pm2 save
pm2 startup
```

6. **Setup Nginx Reverse Proxy:**
```bash
sudo apt install nginx
sudo nano /etc/nginx/sites-available/api
```

Nginx config:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

7. **Setup SSL dengan Let's Encrypt:**
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

### Option 2: Heroku (Mudah tapi Berbayar)

1. **Install Heroku CLI**

2. **Deploy:**
```bash
heroku login
heroku create your-app-name
git push heroku main
heroku config:set API_SECRET_KEY=your-key
heroku config:set JWT_SECRET=your-jwt-secret
# Set semua env variables
```

### Option 3: Railway.app (Gratis untuk Start)

1. Buat akun di railway.app
2. Connect GitHub repo
3. Deploy otomatis
4. Set environment variables di dashboard

### Option 4: Render.com (Gratis untuk Start)

1. Buat akun di render.com
2. New Web Service
3. Connect GitHub repo
4. Set environment variables
5. Deploy

## 🔧 Konfigurasi Extension

Setelah API di-deploy, update extension:

1. **Edit `api-client.js`:**
```javascript
this.apiUrl = 'https://your-api-domain.com/api';
```

2. **Update manifest.json:**
```json
{
  "permissions": [
    "storage",
    "https://your-api-domain.com/*"
  ]
}
```

3. **Get Extension ID:**
- Load extension di Chrome
- Copy Extension ID dari `chrome://extensions`

4. **Update .env di server:**
```env
ALLOWED_ORIGINS=chrome-extension://your-extension-id-here
```

5. **Restart server**

## 📊 API Endpoints

### Authentication
- `POST /api/auth/session` - Create session token

### Instagram Operations
- `POST /api/instagram/user-info` - Get user info
- `POST /api/instagram/follow` - Follow user
- `POST /api/instagram/unfollow` - Unfollow user
- `POST /api/instagram/like` - Like post
- `POST /api/instagram/unlike` - Unlike post
- `POST /api/instagram/comment` - Comment on post
- `POST /api/instagram/followers` - Get followers
- `POST /api/instagram/following` - Get following
- `POST /api/instagram/posts` - Get user posts

### Automation
- `POST /api/automation/create-session` - Create automation session
- `POST /api/automation/next-action` - Get next action
- `POST /api/automation/update-result` - Update action result
- `POST /api/automation/filter-users` - Filter users
- `POST /api/automation/generate-comment` - Generate comment
- `POST /api/automation/session-status` - Get session status

### Analytics
- `POST /api/analytics/analyze-profile` - Analyze user profile
- `POST /api/analytics/analyze-results` - Analyze automation results
- `POST /api/analytics/store` - Store analytics data
- `POST /api/analytics/get` - Get analytics data
- `GET /api/analytics/stats` - Get user statistics

## 🔐 Security Best Practices

1. **Selalu gunakan HTTPS** (SSL Certificate)
2. **Ganti semua secret keys** dengan random strings
3. **Jangan commit .env** ke Git
4. **Update dependencies** secara berkala
5. **Monitor logs** untuk suspicious activity
6. **Backup database** secara berkala
7. **Set firewall rules** di VPS
8. **Gunakan strong passwords**

## 📈 Monitoring

### View Logs dengan PM2:
```bash
pm2 logs instagram-api
pm2 monit
```

### Check Status:
```bash
pm2 status
```

### Restart Server:
```bash
pm2 restart instagram-api
```

## 🐛 Troubleshooting

### Server tidak bisa diakses:
- Check firewall: `sudo ufw status`
- Check nginx: `sudo systemctl status nginx`
- Check PM2: `pm2 status`
- Check logs: `pm2 logs`

### CORS Error:
- Pastikan Extension ID benar di `.env`
- Restart server setelah update `.env`

### License Validation Failed:
- Check LICENSE_API_URL di `.env`
- Check internet connection dari server

### Rate Limit Error:
- Adjust RATE_LIMIT_MAX_REQUESTS di `.env`
- Clear cache: restart server

## 📞 Support

Jika ada masalah, check:
1. Server logs: `pm2 logs`
2. Nginx logs: `sudo tail -f /var/log/nginx/error.log`
3. Extension console: F12 di Chrome

## 📝 License

Proprietary - All Rights Reserved
