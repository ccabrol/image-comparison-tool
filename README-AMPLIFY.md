# Déploiement AWS Amplify

## 🚀 Instructions de déploiement

### 1. Prérequis
- Compte AWS
- Repository Git (GitHub/GitLab/Bitbucket)
- AWS CLI (optionnel)

### 2. Déploiement via Console AWS

1. **Allez sur AWS Amplify Console**
   ```
   https://console.aws.amazon.com/amplify/
   ```

2. **Créer une nouvelle app**
   - Cliquez "New app" > "Host web app"
   - Connectez votre repository Git
   - Sélectionnez la branch `main`

3. **Configuration build**
   - Amplify détectera automatiquement `amplify.yml`
   - Node.js version: 22.11.0 (configuré dans amplify.yml)

4. **Variables d'environnement** (si nécessaire)
   ```
   NODE_VERSION=22.11.0
   NEXT_TELEMETRY_DISABLED=1
   ```

### 3. Configuration Amplify détectée

```yaml
# amplify.yml (déjà créé)
- Build command: npm run build
- Node.js: 22.11.0
- Sharp: Supporté nativement
- Cache: node_modules + .next/cache
```

### 4. URL de déploiement
Après déploiement, votre app sera accessible à:
```
https://[app-id].amplifyapp.com
```

## 🔧 Fonctionnalités supportées

✅ **Sharp image processing**  
✅ **Next.js 15.5.2**  
✅ **API Routes serverless**  
✅ **97+ images quarterCard**  
✅ **WebP comparisons (8 configurations)**  
✅ **Zoom/Pan interface**  
✅ **Drag & drop cards**  

## 🚨 Notes importantes

- **Sharp fonctionne** nativement sur Amplify (Lambda runtime)
- **Auto-scaling** selon le trafic
- **CDN CloudFront** automatique
- **HTTPS** activé par défaut
- **Branch-based deployments** supportés

## 🐛 Troubleshooting

Si problèmes avec Sharp:
```yaml
# Dans amplify.yml, ajoutez:
preBuild:
  commands:
    - npm install --arch=x64 --platform=linux sharp
```