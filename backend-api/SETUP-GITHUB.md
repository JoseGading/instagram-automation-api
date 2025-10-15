# Setup GitHub Repository - Quick Guide

## 🚀 Push Backend API ke GitHub

### Step 1: Create GitHub Repository

1. Buka [github.com](https://github.com)
2. Klik tombol **"New"** atau **"+"** → **"New repository"**
3. Isi:
   - **Repository name**: `instagram-automation-api`
   - **Description**: `Backend API for Instagram Automation Extension`
   - **Visibility**: **Private** (recommended untuk security)
   - **JANGAN** centang "Initialize with README" (sudah ada)
4. Klik **"Create repository"**

### Step 2: Initialize Git & Push

Buka terminal/PowerShell di folder `backend-api/`:

```powershell
# Navigate ke folder backend-api
cd c:\Users\josep\CascadeProjects\instagram-automation-extension\backend-api

# Initialize git (jika belum)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: Instagram Automation API Server"

# Add remote (GANTI dengan URL repo Anda)
git remote add origin https://github.com/YOUR_USERNAME/instagram-automation-api.git

# Push ke GitHub
git branch -M main
git push -u origin main
```

**GANTI `YOUR_USERNAME`** dengan username GitHub Anda!

### Step 3: Verify

Cek di GitHub, semua file sudah terupload KECUALI:
- ✅ `.env` (tidak terupload - aman)
- ✅ `node_modules/` (tidak terupload - aman)
- ✅ File sensitive lainnya (sudah di-gitignore)

---

## 🎯 Setelah Push ke GitHub

### Option A: Deploy ke Railway.app (Tercepat - 5 menit)

1. Buka [railway.app](https://railway.app)
2. Login dengan GitHub
3. Klik **"New Project"**
4. Pilih **"Deploy from GitHub repo"**
5. Pilih repo: `instagram-automation-api`
6. Railway akan auto-detect Node.js dan deploy
7. Tambahkan environment variables di dashboard
8. Done! ✅

### Option B: Deploy ke Render.com (Gratis)

1. Buka [render.com](https://render.com)
2. Login dengan GitHub
3. Klik **"New +"** → **"Web Service"**
4. Connect repo: `instagram-automation-api`
5. Settings:
   - Build Command: `npm install`
   - Start Command: `npm start`
6. Add environment variables
7. Deploy! ✅

### Option C: Clone ke VPS

```bash
# Di VPS
git clone https://github.com/YOUR_USERNAME/instagram-automation-api.git
cd instagram-automation-api
npm install
# Setup .env
npm start
```

---

## 📋 Environment Variables yang Perlu Diset

Setelah deploy, set ini di dashboard hosting:

```
PORT=3000
NODE_ENV=production
API_SECRET_KEY=<generate-random>
JWT_SECRET=<generate-random>
ENCRYPTION_KEY=<generate-random>
LICENSE_API_URL=https://accstorage.com/license-api2
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
ALLOWED_ORIGINS=chrome-extension://YOUR_EXTENSION_ID
IG_APP_ID=936619743392459
```

**Generate random keys:**
```powershell
# PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

Jalankan 3x untuk dapat 3 random keys berbeda.

---

## ⚠️ PENTING: Jangan Commit File Sensitive

File ini **TIDAK BOLEH** di-commit ke GitHub:
- ❌ `.env` (sudah di-gitignore)
- ❌ `node_modules/` (sudah di-gitignore)
- ❌ API keys atau passwords
- ❌ Database credentials

Sudah aman karena ada `.gitignore` ✅

---

## 🔄 Update Code di GitHub

Setelah ada perubahan:

```powershell
cd backend-api
git add .
git commit -m "Update: description of changes"
git push
```

Railway/Render akan auto-redeploy! 🚀

---

## 📞 Troubleshooting

### Error: "remote origin already exists"
```powershell
git remote remove origin
git remote add origin https://github.com/YOUR_USERNAME/instagram-automation-api.git
```

### Error: "Permission denied"
- Setup SSH key atau
- Use HTTPS dengan personal access token

### Push gagal
```powershell
git pull origin main --allow-unrelated-histories
git push -u origin main
```

---

## ✅ Next Steps

1. ✅ Push ke GitHub
2. ✅ Deploy ke Railway/Render
3. ✅ Set environment variables
4. ✅ Get API URL
5. ✅ Update extension dengan API URL
6. ✅ Test!

**Estimated time: 10-15 menit total** 🎉
