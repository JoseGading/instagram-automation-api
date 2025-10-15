# Quick Deploy Guide - 15 Menit Setup

Panduan cepat untuk deploy API server dalam 15 menit.

## 🚀 Option 1: Railway.app (Tercepat & Gratis)

### Step 1: Persiapan (2 menit)
1. Buat akun di [railway.app](https://railway.app)
2. Connect GitHub account
3. Push kode ke GitHub repo

### Step 2: Deploy (3 menit)
1. Di Railway dashboard, klik **"New Project"**
2. Pilih **"Deploy from GitHub repo"**
3. Pilih repository Anda
4. Railway akan auto-detect Node.js dan deploy

### Step 3: Set Environment Variables (5 menit)
Di Railway dashboard → Variables tab, tambahkan:

```
PORT=3000
NODE_ENV=production
API_SECRET_KEY=<generate-random-32-chars>
JWT_SECRET=<generate-random-32-chars>
ENCRYPTION_KEY=<generate-random-32-chars>
LICENSE_API_URL=https://accstorage.com/license-api2
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
ALLOWED_ORIGINS=chrome-extension://YOUR_EXTENSION_ID
IG_APP_ID=936619743392459
```

**Generate random keys:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Step 4: Get Domain (2 menit)
1. Railway auto-generate domain: `your-app.railway.app`
2. Copy domain URL
3. Update `api-client.js`: 
```javascript
this.apiUrl = 'https://your-app.railway.app/api';
```

### Step 5: Update Extension (3 menit)
1. Load extension di Chrome
2. Copy Extension ID dari `chrome://extensions`
3. Update `ALLOWED_ORIGINS` di Railway variables
4. Redeploy (Railway auto-redeploy on variable change)

**DONE! ✅**

---

## 🚀 Option 2: Render.com (Gratis)

### Step 1: Setup (2 menit)
1. Buat akun di [render.com](https://render.com)
2. Connect GitHub

### Step 2: Create Web Service (3 menit)
1. Dashboard → **"New +"** → **"Web Service"**
2. Connect repository
3. Settings:
   - **Name**: instagram-automation-api
   - **Environment**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free

### Step 3: Environment Variables (5 menit)
Add environment variables (sama seperti Railway)

### Step 4: Deploy (5 menit)
1. Klik **"Create Web Service"**
2. Wait for deployment (3-5 menit)
3. Copy URL: `https://your-app.onrender.com`

**DONE! ✅**

---

## 🚀 Option 3: VPS DigitalOcean (Paling Powerful)

### Step 1: Create Droplet (2 menit)
1. Buat akun [DigitalOcean](https://digitalocean.com)
2. Create Droplet:
   - **Image**: Ubuntu 22.04
   - **Plan**: Basic $6/month
   - **Region**: Singapore/US
   - **Authentication**: SSH Key

### Step 2: Connect & Setup (5 menit)
```bash
# Connect via SSH
ssh root@your_droplet_ip

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
sudo npm install -g pm2

# Install Git
sudo apt-get install git -y
```

### Step 3: Deploy App (3 menit)
```bash
# Clone repo
git clone your-repo-url
cd backend-api

# Install dependencies
npm install

# Create .env
nano .env
# Paste environment variables, save (Ctrl+X, Y, Enter)

# Start with PM2
pm2 start server.js --name instagram-api
pm2 save
pm2 startup
```

### Step 4: Setup Nginx (3 menit)
```bash
# Install Nginx
sudo apt install nginx -y

# Create config
sudo nano /etc/nginx/sites-available/api
```

Paste config:
```nginx
server {
    listen 80;
    server_name your_droplet_ip;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# Open firewall
sudo ufw allow 'Nginx Full'
sudo ufw allow OpenSSH
sudo ufw enable
```

### Step 5: Setup Domain (Optional, 2 menit)
1. Point domain A record ke droplet IP
2. Update nginx config dengan domain
3. Install SSL:
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-domain.com
```

**DONE! ✅**

---

## 📋 Post-Deployment Checklist

### 1. Test API Health
```bash
curl https://your-api-url.com/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": 1234567890,
  "version": "1.0.0"
}
```

### 2. Update Extension

**File: `api-client.js`**
```javascript
this.apiUrl = 'https://your-api-url.com/api';
```

**File: `manifest.json`**
```json
{
  "permissions": [
    "storage",
    "sidePanel",
    "notifications",
    "https://www.instagram.com/*",
    "https://your-api-url.com/*"
  ]
}
```

### 3. Get Extension ID
1. Load extension di Chrome
2. Go to `chrome://extensions`
3. Enable Developer Mode
4. Copy Extension ID (contoh: `abcdefghijklmnopqrstuvwxyz123456`)

### 4. Update Server ALLOWED_ORIGINS
Update environment variable:
```
ALLOWED_ORIGINS=chrome-extension://abcdefghijklmnopqrstuvwxyz123456
```

**Railway/Render**: Update di dashboard, auto-redeploy
**VPS**: Update `.env`, restart: `pm2 restart instagram-api`

### 5. Test Extension
1. Reload extension di Chrome
2. Open Instagram
3. Open extension sidepanel
4. Test follow/unfollow
5. Check console untuk errors (F12)

---

## 🔧 Troubleshooting

### Error: "Not allowed by CORS"
**Fix**: Update `ALLOWED_ORIGINS` dengan Extension ID yang benar

### Error: "Failed to fetch"
**Fix**: 
- Check API URL di `api-client.js`
- Check server is running
- Check HTTPS (not HTTP)

### Error: "License validation failed"
**Fix**: Check `LICENSE_API_URL` di environment variables

### Error: "Rate limit reached"
**Fix**: Adjust `RATE_LIMIT_MAX_REQUESTS` di environment variables

### Server not responding
**Railway/Render**: Check logs di dashboard
**VPS**: 
```bash
pm2 logs instagram-api
pm2 status
```

---

## 📊 Monitoring

### Railway/Render
- Check logs di dashboard
- Monitor usage & metrics

### VPS
```bash
# View logs
pm2 logs instagram-api

# Monitor
pm2 monit

# Status
pm2 status

# Restart
pm2 restart instagram-api
```

---

## 💰 Cost Comparison

| Provider | Free Tier | Paid Plan | Best For |
|----------|-----------|-----------|----------|
| Railway | 500 hrs/month | $5/month | Quick start, testing |
| Render | 750 hrs/month | $7/month | Production, reliable |
| DigitalOcean | - | $6/month | Full control, scalable |
| Heroku | - | $7/month | Easy deploy |

**Recommendation**: 
- **Testing**: Railway (gratis, cepat)
- **Production**: DigitalOcean VPS (powerful, scalable)
- **Easy**: Render (balance antara mudah & reliable)

---

## 🎉 Success!

Jika semua berjalan lancar:
- ✅ API server running
- ✅ Extension connected
- ✅ License validated
- ✅ Automation working

**Your code is now protected!** 🔒

Logika penting ada di server, tidak bisa di-deobfuscate dari extension.

---

## 📞 Need Help?

1. Check logs (server & extension console)
2. Verify all environment variables
3. Test API health endpoint
4. Check CORS settings
5. Verify Extension ID

**Common Issues**: 99% masalah adalah CORS (Extension ID salah) atau API URL salah.
