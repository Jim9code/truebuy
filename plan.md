# TrueBuy – MVP Product Plan

## 1. Overview
TrueBuy is an AI-powered product verification app built to help users determine whether a product is original, fake, or worth buying. Users can upload images or use a real-time camera mode where AI analyzes the item and guides them on what to check. TrueBuy focuses on trust, simplicity, and accuracy.

---

## 2. MVP Goals
- Allow users to quickly verify products before buying.
- Build trust using AI-powered visual analysis.
- Make the app extremely simple to use (3 steps: open → scan → verdict).
- Deliver fast, actionable results.

---

## 3. MVP Core Features

### 3.1 Image Upload Verification
Users upload 1–5 product images.  
AI returns:
- Original vs Fake probability %
- Worth it / Not worth it
- Red flags (logos, materials, stitching, packaging errors)
- Expected price range in Nigeria
- Better recommended alternatives
- Summary explanation

### 3.2 Real-Time Camera AI (Frame-by-Frame Mode)
User opens “Live Check” mode.  
App streams **1 frame per second** to the backend.  
AI:
- Analyzes each frame
- Tells user what it sees
- Asks the user to adjust angles
- Asks for zoomed parts
- Guides the user until enough data is collected
- Provides final verdict

### 3.3 Account System (Auth)
- Register with email + password
- Login
- Logout
- Profile screen
- Basic JWT authentication

### 3.4 Product Check History
- Stores past verifications
- Shows:
  - Date
  - Product name/short description
  - AI result
  - Images used
- Allows re-checking or deleting

### 3.5 Clean UI/UX
Screens:
- Home (Upload or Live Check)
- Upload Verification Screen
- Real-Time Camera Check Screen
- Results Screen
- History
- Login / Register
- Profile

### 3.6 Backend API (Node.js + Express)
Endpoints:
- `POST /auth/register`
- `POST /auth/login`
- `POST /check/upload`
- `POST /check/live-frame`
- `POST /history/save`
- `GET /history/list`

---

## 4. Technology Stack

### 4.1 Frontend (React Native + Expo)
- Expo Router
- Expo Camera
- Expo Image Picker
- Zustand for state management
- Axios for API calls

### 4.2 Backend
- Node.js + Express
- MySQL (PlanetScale, Aiven, or Neon MySQL)
- JWT Authentication

### 4.3 AI
- OpenAI GPT (Vision)
- Prompt engineered for product verification

---

## 5. Data Flow

### 5.1 Image Upload Mode
1. User uploads photos  
2. Client sends images → backend  
3. Backend sends images → OpenAI  
4. OpenAI responds with structured result (JSON)  
5. Backend saves result in DB  
6. Frontend displays verdict  

### 5.2 Real-Time Mode
1. Camera captures a frame every 1 second  
2. Sends Base64 → backend  
3. Backend → OpenAI Vision  
4. OpenAI returns:  
   - What it sees  
   - What user should show next  
   - Optional preliminary decisions  
5. When AI is confident, a final result is generated  
6. Session ends and stored to history  

---

## 6. UX Flow Summary

### **Flow A – Upload Check**
Home → Upload → Verify → AI Result → Save to history

### **Flow B – Real-Time Check**
Home → Live Check → Stream AI session → Final Verdict → Save to history

### **Flow C – Auth**
Login → Home  
Register → Home

### **Flow D – History**
History → View result → Re-run check

---

## 7. Brand & Visual Identity

### 7.1 Colors
- Primary Blue: `#2D6CDF`
- Success Green: `#22C55E`
- Error Red: `#EF4444`
- Text Slate: `#1E293B`
- Background: `#F5F7FA`

### 7.2 Logo Concept
- Shield + Checkmark  
- Blue outline  
- White check  
- Small green AI dot  
Represents trust, safety, and AI verification.

---

## 8. MVP Success Metrics
- Users complete at least 1 verification per session.
- Real-time mode runs smoothly under 2–4 seconds per frame.
- AI accuracy feels helpful (subjective user rating > 4/5).
- Users return at least 2 times within the first week.

---

## 9. Post-MVP Features (Future)
- Serial number verification APIs.
- Full car inspection mode with AI guidance.
- Engine sound analysis.
- Marketplace price comparison.
- Bargaining assistant.
- Subscription/monetization options.
- Community reviews.
- Seller verification badges.
- Multilingual support (English, Pidgin, Hausa, Yoruba, Igbo).

---

## 10. MVP Timeline

### Week 1
- UI screens + navigation  
- Auth + profile  
- Image upload flow

### Week 2
- Backend setup  
- Image verification AI endpoint  
- History storage

### Week 3
- Real-time camera mode  
- Frame streaming endpoint  
- Preliminary → final results flow  

### Week 4
- Testing  
- Fixing edge cases  
- Deployment (Backend + APK)

---

## 11. Final Notes
This MVP is designed to be:
- Fast to build  
- Easy to extend  
- Impressive to users  
- Ready to scale into a full AI verification ecosystem  

TrueBuy’s MVP focuses on a killer feature: **AI that helps you avoid fake or overpriced products instantly.**
