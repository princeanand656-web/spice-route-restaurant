# Spice Route Restaurant — Full Stack Website

A beginner-friendly restaurant ordering project built with:
- Frontend: HTML, CSS, vanilla JavaScript
- Backend: Node.js (built-in HTTP server)
- Data storage: `data/orders.json` (persistent local JSON file)
- API: REST-style endpoints

No third-party npm packages are required. Node.js 18+ is recommended.

## Run locally

1. Install Node.js from https://nodejs.org/
2. Clone or download this repository.
3. Open the project folder in VS Code.
4. Open VS Code Terminal → New Terminal.
5. Run:

   ```bash
   npm start
   ```

6. Open this address in your browser:

   http://localhost:3000

## Features

- Responsive restaurant homepage
- Menu categories and menu loaded from backend API
- Add-to-cart and quantity controls
- Checkout form with basic validation
- Orders saved persistently in `data/orders.json`
- Key-protected admin endpoint to view orders
- Scroll animations, progress bar, active nav highlight and back-to-top button

## API endpoints

- `GET /api/health` — check server status
- `GET /api/menu` — get menu data
- `POST /api/orders` — validate and save an order
- `GET /api/admin/orders?key=YOUR_KEY` — view saved orders (needs `ADMIN_KEY`)

Example POST body:

```json
{
  "name": "Demo Customer",
  "phone": "9876543210",
  "address": "Main Road, Dumka, Jharkhand",
  "items": [
    { "id": 1, "quantity": 2 },
    { "id": 4, "quantity": 1 }
  ]
}
```

## View demo orders

The admin endpoint is off by default. Start the server with your own key.

Windows PowerShell:

```powershell
$env:ADMIN_KEY="choose-a-secret"; npm start
```

macOS / Linux:

```bash
ADMIN_KEY=choose-a-secret npm start
```

Then open `http://localhost:3000/api/admin/orders?key=choose-a-secret`.

This is a simple demo check. A real business needs proper login, rate limiting, HTTPS and a database.

## Customize

- Change menu items and prices in `server.js` inside the `menu` array.
- Change restaurant name, address and phone in `public/index.html`.
- Change colours and layout in `public/styles.css`.
- Frontend behavior is in `public/app.js`.
- Saved demo orders are stored in `data/orders.json`.

## Important limitations

This is a learning/demo ordering site. It does not process real payments, send SMS, calculate delivery fees, or provide real restaurant operations. Replace all demo contact details before publishing. The remote food photos are loaded from Unsplash and require an internet connection; the rest of the app runs locally.
