# Scholarship Management System

A complete client-side scholarship management system that runs entirely in the browser using IndexedDB for data storage. Perfect for deployment on Vercel, GitHub Pages, or any static hosting service with no backend required.

## Features

- **Complete CRUD Operations**: Manage users, scholarships, applications, and documents
- **Client-Side Storage**: Uses IndexedDB for persistent browser storage
- **Authentication System**: Secure login/logout for admin and students
- **Dual Interface**: Separate admin and student portals
- **No Backend Required**: Runs entirely in the browser
- **Easy Deployment**: Deploy to Vercel, GitHub Pages, or any static host
- **Modern UI**: Clean, responsive design with proper link styling and color palette

## Quick Start

### Option 1: Open Directly in Browser
1. **Navigate** to the `Dreii23.github.io` folder
2. **Double-click** `login.html` to open in your browser
3. **Login** with default credentials:
   - Username: `admin`
   - Password: `123`

### Option 2: Use Local Server (Recommended)
```bash
# Navigate to project folder
cd Dreii23.github.io

# Python 3
python -m http.server 8000

# Or Node.js
npx http-server -p 8000
```
Then open: **http://localhost:8000/login.html**

That's it! The system runs entirely in your browser.

## Default Credentials

- **Admin**: username `admin`, password `123`
- **Students**: Register through the student registration page

## Project Structure

```
.
├── index.html              # Admin dashboard
├── login.html              # Admin login
├── register.html           # Admin registration
├── scholarships.html       # Scholarship management
├── applications.html       # Application review
├── applicants.html         # Applicant management
├── reports.html           # Reports
├── student-*.html         # Student portal pages
├── js/
│   ├── database.js       # IndexedDB database manager
│   ├── api.js            # API layer
│   ├── student.js        # Student portal logic
│   └── script.js         # Admin portal logic
├── css/
│   └── styles.css        # Student styles
└── style.css             # Admin styles
```

## How It Works

### Data Storage

The system uses **IndexedDB** (browser database) to store all data locally:
- Users (admin and students)
- Scholarships
- Applications
- Documents

All data persists in your browser and is available across sessions.

### Authentication

- Session-based authentication using `sessionStorage`
- Passwords are hashed before storage
- 24-hour session expiration
- Automatic logout on session expiry

### CRUD Operations

All database operations are handled client-side:

**Users:**
- Create, read, update, delete users
- Role-based access (admin/student)
- Password hashing

**Scholarships:**
- Create and manage scholarships
- Status tracking (active/inactive)
- Deadline management

**Applications:**
- Submit scholarship applications
- Track application status (pending/approved/rejected)
- Filter and search applications

**Documents:**
- Upload document metadata
- Track document status
- Link documents to students

## Usage

### Admin Portal

1. **Login** at `login.html` (username: `admin`, password: `123`)
2. **Dashboard** - View statistics and recent applications
3. **Scholarships** - Create, edit, delete scholarships
   - Click "+ Add Scholarship" to create
   - Click "Edit" to modify
   - Click "Delete" to remove
4. **Applications** - View and manage applications
   - Click "View" to see details
   - Click "Approve" or "Reject" to update status
   - Use search and filter to find specific applications
5. **Applicants** - Manage student applicants
   - Click "+ Add" to create new applicant
   - Click "Edit" to modify applicant info
   - Click "Delete" to remove applicant
6. **Reports** - View and export application reports
   - Click "Download" to export individual reports
   - Click "Export All" to download all reports

### Student Portal

1. **Register** at `student-register.html`
2. **Login** at `student-login.html`
3. **Dashboard** - View available scholarships and your applications
4. **My Applications** - View and track your submitted applications
5. **Documents** - Upload required documents (PDF format)

## Browser Compatibility

Works in all modern browsers that support:
- IndexedDB
- ES6 JavaScript
- SessionStorage

Tested on:
- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## Data Export/Import

Data can be exported from IndexedDB for backup:

```javascript
const data = await window.api.exportData();
console.log(data); // JSON object with all data
```

## Security Notes

- All data is stored locally in the browser
- Passwords are hashed (simple hash for demo purposes)
- No data is sent to external servers
- Each browser has its own isolated database

## Deployment

### Deploy to Vercel (Recommended)

Vercel provides fast, global CDN hosting with automatic HTTPS and easy GitHub integration.

#### Prerequisites
- A GitHub account
- A Vercel account (free at [vercel.com](https://vercel.com))

#### Step-by-Step Deployment

**1. Push Your Code to GitHub**

If you haven't already, create a GitHub repository and push your code:

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit changes
git commit -m "Initial commit"

# Add your GitHub repository as remote (replace with your repo URL)
git remote add origin https://github.com/yourusername/your-repo-name.git

# Push to GitHub
git branch -M main
git push -u origin main
```

**2. Import Project to Vercel**

1. Go to [vercel.com](https://vercel.com) and sign in (or create an account)
2. Click **"Add New..."** → **"Project"**
3. Click **"Import Git Repository"**
4. Select your GitHub repository from the list
5. If you don't see your repository:
   - Click **"Adjust GitHub App Permissions"**
   - Grant Vercel access to your repositories
   - Refresh and select your repository

**3. Configure Project Settings**

Vercel will auto-detect your project. Configure these settings:

- **Framework Preset**: Select **"Other"** (since this is a static site)
- **Root Directory**: 
  - If your files are in the root: Leave as `./`
  - If your files are in `Dreii23.github.io` folder: Set to `Dreii23.github.io`
- **Build Command**: Leave empty (no build needed for static files)
- **Output Directory**: 
  - If your files are in the root: Leave as `./`
  - If your files are in `Dreii23.github.io` folder: Set to `Dreii23.github.io`
- **Install Command**: Leave empty (no dependencies to install)

> **Note**: The `vercel.json` file in the root directory helps Vercel serve static files correctly. If your files are in a subdirectory, you may need to adjust the Root Directory setting.

**4. Deploy**

1. Click **"Deploy"**
2. Wait for deployment to complete (usually 30-60 seconds)
3. Your site will be live at a URL like: `https://your-project-name.vercel.app`

**5. Custom Domain (Optional)**

1. Go to your project dashboard on Vercel
2. Click **"Settings"** → **"Domains"**
3. Add your custom domain
4. Follow DNS configuration instructions

#### Automatic Deployments

Vercel automatically deploys:
- Every push to the `main` branch (production)
- Every push to other branches (preview deployments)
- Every pull request (preview deployments)

#### Updating Your Site

Simply push changes to GitHub:

```bash
git add .
git commit -m "Update features"
git push
```

Vercel will automatically detect and deploy the changes within minutes.

### Deploy to GitHub Pages (Alternative)

1. Push this repository to GitHub
2. Go to repository **Settings** → **Pages**
3. Select source branch (usually `main`)
4. Select root folder (or `/Dreii23.github.io` if files are in subdirectory)
5. Click **Save**
6. Your site will be available at `https://username.github.io/repository-name/`

## Development

No build process required. Simply:
1. Edit HTML/CSS/JS files
2. Refresh browser to see changes
3. Data persists in IndexedDB

## Testing CRUD Operations

### Create (C)
- **Scholarships**: Click "+ Add Scholarship" → Fill form → Save
- **Applicants**: Click "+ Add" → Fill form → Save
- **Applications**: Students apply from dashboard
- **Documents**: Students upload from documents page

### Read (R)
- All pages automatically load and display data from IndexedDB
- Dashboard shows statistics
- Tables show all entries
- Click "View" buttons to see details

### Update (U)
- **Scholarships**: Click "Edit" → Modify → Save
- **Applicants**: Click "Edit" → Modify → Save
- **Applications**: Click "Approve" or "Reject" to update status

### Delete (D)
- **Scholarships**: Click "Delete" → Confirm
- **Applicants**: Click "Delete" → Confirm (also deletes related applications/documents)

## Troubleshooting

**Buttons not working?**
1. Open browser DevTools (F12)
2. Check Console tab for JavaScript errors
3. Verify `js/database.js`, `js/api.js`, and `js/admin.js` are loaded
4. Check Application tab → IndexedDB → ScholarshipDB exists

**Data not persisting?**
- IndexedDB data is stored per browser/domain
- Clearing browser data will delete IndexedDB
- Each browser has separate data storage

**Login not working?**
- Default admin is created automatically: username `admin`, password `123`
- Check browser console for errors
- Try clearing browser cache and reloading
- Verify IndexedDB was created (DevTools → Application → IndexedDB)

**Page not loading?**
- Ensure all script files are in correct paths
- Check browser console for 404 errors
- Verify HTML file structure
- Make sure you're using a modern browser (Chrome, Firefox, Edge, Safari)

**Vercel Deployment Issues?**
- Ensure all files are committed and pushed to GitHub
- Check Vercel deployment logs for errors (click on the deployment in Vercel dashboard)
- Verify `vercel.json` is in the root directory
- If files are in a subdirectory, set Root Directory in Vercel project settings
- Make sure Framework Preset is set to **"Other"** (not a framework like Next.js)
- Check that all file paths in HTML are relative (not absolute)
- Clear browser cache and try again
- Check that IndexedDB is supported in your browser (should work in all modern browsers)

## Recent Updates

### UI/UX Improvements
- **Enhanced Login/Register Pages**: Improved alignment and spacing for better visual hierarchy
- **Link Styling**: Properly styled hyperlinks with brand color (#8b0000) and smooth hover effects
- **Input Focus States**: Added visual feedback with border color change when focusing on form inputs
- **Responsive Design**: Better mobile and tablet support with improved spacing
- **Color Palette**: Consistent use of dark red (#8b0000) theme throughout authentication pages
- **Button Styling**: Full-width buttons with hover effects for better user experience

### Bug Fixes
- **IndexedDB Transaction Errors**: Fixed "transaction has finished" errors on Vercel deployment
- **Database Initialization**: Improved error handling and timing for sample data creation
- **Transaction Management**: Better handling of async operations in database transactions

## License

This project is open source and available for educational purposes.

## Support

For issues or questions, check the browser console for error messages. All data is stored locally in IndexedDB and can be inspected using browser developer tools.

---

**Note**: This is a client-side only application. All data is stored in the browser's IndexedDB. Clearing browser data will remove all stored information.
