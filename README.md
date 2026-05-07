# 🐫 HydroCamel

HydroCamel is a beautiful, privacy-focused, progressive web app (PWA) hydration tracker built for the r/HydroHomies community. It tracks your daily water intake with a clean, ad-free experience, a beautiful glassmorphism UI, and integrations with Apple Health and Google Fit.

## ✨ Features

- **Beautiful Glassmorphism UI**: A premium, modern interface with vibrant colors, soft blurs, and playful micro-animations.
- **Progressive Web App (PWA)**: Installable directly to your home screen on iOS and Android. Works completely offline.
- **Weather-Aware Goals**: Uses the Open-Meteo API to adjust your hydration goal based on your local temperature (adds water needs on hot days).
- **Multiple Beverages**: Track water, tea, coffee, and juice.
- **Activity Logging**: Log workouts, running, or walking to automatically boost your daily hydration goal.
- **Health Integrations**: Sync your water intake seamlessly with Apple Health and Google Fit (via Capacitor Plugins).
- **Haptic Feedback**: Enjoy satisfying device vibrations when logging your drinks.
- **Privacy First**: Zero tracking. Zero ads. All data is stored locally on your device.

## 🚀 Getting Started

HydroCamel is built with plain HTML, CSS, and Vanilla JavaScript, making it incredibly lightweight and easy to run or modify.

### Prerequisites

To run this project locally, you just need a basic HTTP server. No complex build tools or `npm install` are required for the web version.

### Running Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/hydrocamel.git
   cd hydrocamel
   ```

2. Start a local server:
   ```bash
   python3 -m http.server 8080
   # OR using Node
   npx serve .
   ```

3. Open your browser and navigate to `http://localhost:8080`

### Deploying Native Apps (iOS & Android)

HydroCamel is ready to be bundled into native apps using [Capacitor](https://capacitorjs.com/).

1. Initialize Capacitor:
   ```bash
   npm init -y
   npm install @capacitor/cli @capacitor/core
   npx cap init HydroCamel com.example.hydrocamel --web-dir .
   ```

2. Add iOS and Android platforms:
   ```bash
   npm install @capacitor/ios @capacitor/android
   npx cap add ios
   npx cap add android
   ```

3. Sync the code and open in Xcode / Android Studio:
   ```bash
   npx cap sync
   npx cap open ios
   npx cap open android
   ```

## 🛠 Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Design System**: Custom CSS Glassmorphism
- **Storage**: LocalStorage API with strict validation
- **APIs**: Open-Meteo for Weather data
- **Security**: Strict Content Security Policy (CSP) implementation

## 🔐 Security & Privacy

HydroCamel implements a strict Content Security Policy (CSP) that only allows connections to the Open-Meteo API and restricts inline scripts. Data saved in LocalStorage is strictly typed and validated upon loading to prevent DOM-based XSS attacks.

## 📄 License

This project is open-source and available under the MIT License. Drink water! 💧
