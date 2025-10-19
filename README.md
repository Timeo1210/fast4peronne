# 🎲 Le Péronne — Jeu de dés

Petit site **100% statique** (HTML/CSS/JS) pour jouer au *Péronne* sur mobile :  
lancer les dés, afficher les **combos** et les **règles**, avec **animations**, **sons**, **vibrations** et un **design épuré**.

---

## ✨ Fonctionnalités

- 📱 **Mobile-first** (zones tactiles larges, haptique, responsive)
- 🎞️ **Animations fluides** des dés (via GSAP)
- 🔊 **Effets sonores** intégrés (WebAudio API, sans fichiers externes)
- 🎚️ **Sons et vibrations** activables/désactivables
- 🌞 **Thème clair** par défaut + bouton de **toggle** (☀️/🌙)
- 📜 **Modale de règles** claire et lisible sur mobile
- 💬 **Texte de résultat dynamique** à chaque lancer
- 🎉 **Confettis d’apéro** (pour les combos “5-1”)
- ⚙️ **Debug intégré** : `lancer(3,3)` dans la console
- 🧩 Règles spéciales et combos automatiques

---

## 🧩 Règles prises en charge

| Dé | Effet |
|----|--------|
| **2 - 1** | 👑 *Tu es le Péronne* → bois ton verre cul-sec. À chaque **3** sorti, le Péronne boit. |
| **5 - 2** | 👍 *Pouce sur le front* → le dernier à le faire boit. |
| **6 - 2** | 🖐️ *Main derrière la tête* → le dernier à le faire boit. |
| **4 - 1** | 😈 *CATIN* → celui qui a lancé boit. |
| **5 - 1** | 🍻 *APÉRO* → tout le monde boit ! |
| **6 - 6** | 👑 *Roi/Règle de cour* → le lanceur devient le Roi. On le vouvoie, pas d’insulte. Il ne boit jamais seul. |
| **Doubles (autres)** | Distribue autant de gorgées que la valeur du dé, puis rejoue. |
| **3 doubles de suite** | Invente une nouvelle règle ! |

