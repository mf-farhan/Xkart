# Xkart Store: Handover Guide

## 1. Files in this package

| File | What it is |
|---|---|
| `index.html` | The customer store (one file, no other code files needed) |
| `admin.html` | The admin panel for the owner (one file) |
| `farmpay-qr.jpg` | FarmPay scanner image shown at checkout. Keep it in the same folder as `index.html` |
| `README.md` | This guide |

Keep all four files in **one folder**. Nothing else is needed.

## 2. What the store includes

**Customer store (`index.html`)**
- Language selection on first open: English, മലയാളം, हिन्दी, العربية (right-to-left), ಕನ್ನಡ.
- Sign up with email or phone number, plus name, area and GPS location. No OTP.
- Sign in with email or phone number and password.
- Home page: search, location, account, wishlist and cart; category strip; banner slider; Deals of the day; Shop by category; Best sellers.
- Category pages with sort (featured, top rated, price), price slider and "in stock only" filter.
- Product page with photo, rating, MRP and discount, quantity, Add to cart, Buy now, wishlist and description.
- Cart, delivery details and checkout. Checkout shows the FarmPay scanner directly, and the order is placed after the customer presses "I have paid, place order".
- Account page: profile, delivery address, GPS location and order history.
- Settings page: language, area, address and location.
- Mobile bottom navigation (Home, Categories, Wishlist, Account, Cart). Works on Android, iPhone and desktop.

**Admin panel (`admin.html`)**
- Dashboard with counts and order value. Button to load sample data into an empty store.
- Products: add, edit, delete; photo upload or image link; selling price, MRP, stock, rating; "Deals of the day" flag.
- Categories: add and delete (with an icon).
- Banners: add, hide/show, delete; each banner links to a category.
- Orders: status (New, Confirmed, Packed, Shipped, Delivered, Cancelled), customer contact, map link, WhatsApp button.
- Customers: name, email, phone, area, address and map.
- Settings: store name, support email and address (shown to customers); owner WhatsApp number (private, never shown to customers).

Delete buttons ask for a second tap ("Tap again to delete") so nothing is removed by accident.

## 3. Information needed from the buyer (client)

Before the store goes live, collect these from the buyer:

1. **Store name** and logo file (PNG, with transparent background if possible). The default is the text logo "Xkart".
2. **Support email** that customers see (default: zovark62@gmail.com).
3. **Store address** shown in the footer.
4. **Owner WhatsApp number** with country code (used only in the admin panel).
5. **Payment:** the FarmPay scanner image (`farmpay-qr.jpg`) and the account name it is registered to. Confirm the payment flow: customers pay by scanning, then press "I have paid". Payments must be checked by the owner before shipping.
6. **Currency** and symbol (default: ₹). Change `XK.CURRENCY` in both files.
7. **Languages** to show (default: five listed above). Ask which of these are needed.
8. **Product list:** names, categories, prices, MRP, stock, short descriptions and photos (JPG or PNG, square works best).
9. **Banners:** title, text, button text and the category each banner should link to.
10. **Admin PIN.** Change it from the default before going live (see section 5).
11. **Hosting account and domain name** (optional, for example xkart.in).
12. **Firebase project** (see section 6). Needed for real accounts, shared products and orders across phones.

## 4. How to open and test the files

**Quick test (no setup needed):**
1. Go to https://app.netlify.com/drop and drag the whole folder onto the page. You get a secure link such as `https://xyz.netlify.app`.
2. Open `https://xyz.netlify.app/index.html` on the phone for the store.
3. Open `https://xyz.netlify.app/admin.html` for the admin panel. Enter the PIN.
4. Location and secure features only work on the `https://` link. Files opened directly from a file manager (`content://` or `file://`) may refuse location and may not save data reliably.

**Important:** without a database, data is stored only in the browser on that device. Products added on one phone do not appear on another phone, and accounts created on one device cannot sign in on another. Section 6 explains how to fix this.

## 5. Changing the admin PIN and other settings

Open `admin.html` and `index.html` in a text editor (Notepad, VS Code, or any editor). Look for:
- `ADMIN_PIN: "xkart123"` in `admin.html`: change to a private PIN.
- `CURRENCY: "₹"` in both files.
- `STORE: { name, email, address }` in both files: store name, support email, address.
- Owner WhatsApp number: do not edit in code. Set it in the admin panel under Settings → Owner WhatsApp (private).

Save and upload the changed files again (Netlify Drop: drag the folder again).

## 6. Connecting the database (Firebase)

Firebase stores products, categories, banners, orders, accounts and settings online, so all phones see the same data.

1. Go to https://console.firebase.google.com and create a project.
2. **Authentication:** Build → Authentication → Get started → Sign-in method → enable **Email/Password**.
3. **Firestore:** Build → Firestore Database → Create database → start in production mode, choose a location close to the customers.
4. **Web app config:** Project settings → General → Your apps → Add app (web) → copy the `firebaseConfig` object.
5. Paste it into `index.html` and `admin.html`, replacing `FIREBASE_CONFIG: null` with the object, for example:
   `FIREBASE_CONFIG: { apiKey: "...", authDomain: "...", projectId: "...", storageBucket: "...", messagingSenderId: "...", appId: "..." },`
6. Create the owner's login: open `admin.html`'s store page and sign up with the owner's email. Then in Firebase: Authentication → Users → copy the owner's **User UID**.
7. **Firestore rules:** Firestore Database → Rules → replace with the rules below, putting the owner's UID where it says `YOUR_ADMIN_UID`, then Publish:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() { return request.auth != null && request.auth.uid == "YOUR_ADMIN_UID"; }
    match /products/{id}   { allow read: if true;  allow write: if isAdmin(); }
    match /categories/{id} { allow read: if true;  allow write: if isAdmin(); }
    match /banners/{id}    { allow read: if true;  allow write: if isAdmin(); }
    match /config/{name}   { allow read: if name == "public" || isAdmin(); allow write: if isAdmin(); }
    match /orders/{id} {
      allow create: if request.auth != null;
      allow read:   if isAdmin() || resource.data.uid == request.auth.uid;
      allow update: if isAdmin();
    }
    match /users/{uid} {
      allow read, write: if request.auth != null && (request.auth.uid == uid || isAdmin());
    }
  }
}
```

8. Redeploy both files. The store and admin now share the same data on every device.

**Notes on Firebase mode**
- Phone-number accounts use an internal login address (for example `9562638431@phone.xkart.app`). Customers only see their phone number. No OTP is sent.
- Admin PIN is a simple lock inside the page. Once Firebase is connected, the real protection is the Firestore rule with the owner's UID.

## 7. Known limits (be clear with the buyer)

- **Payment is manual.** The customer scans the FarmPay QR and presses "I have paid". The owner confirms the payment and updates the order status. No automatic payment confirmation.
- **Phone sign-up has no OTP.** Anyone can register any phone number. Add OTP later with Firebase Phone Auth if needed.
- **Stock is not reduced automatically** when an order is placed. The owner updates stock in the admin panel.
- **No reviews, order tracking page or delivery partner integration** yet. These are next-phase features.
- **Product photos:** the store shows them as uploaded. Use square photos for the neatest look.
- **Area names from GPS:** the store saves latitude and longitude. Showing the area name needs a Google Maps API key (not included).
- **Admin PIN is visible** to anyone who views the page source. Use Firebase for real security.
- **Languages:** only the interface text is translated. Product names and descriptions are entered by the owner in one language.

## 8. Checklist before handover

- [ ] Opened the store on an Android phone and an iPhone via the `https` link.
- [ ] Created an account with email, and another with phone number, and signed in with both.
- [ ] Set location on the phone and confirmed it saves.
- [ ] Changed language and checked the page changes.
- [ ] Added a category, product (with photo), and banner in admin; each appears in the store.
- [ ] Placed an order and saw it in the admin Orders page.
- [ ] Changed the admin PIN and the store details.
- [ ] Firebase connected (if buyer wants multi-device use) and rules applied.
