# Scholarship Management System

A complete client-side scholarship management system that runs entirely in the browser using IndexedDB for data storage. Perfect for GitHub Pages deployment with no backend required.

## Features

- **Complete CRUD Operations**: Manage users, scholarships, applications, and documents
- **Client-Side Storage**: Uses IndexedDB for persistent browser storage
- **Authentication System**: Secure login/logout for admin and students
- **Dual Interface**: Separate admin and student portals
- **No Backend Required**: Runs entirely in the browser
- **GitHub Pages Ready**: Deploy directly to GitHub Pages

## Quick Start

1. **Clone or Download** this repository
2. **Open** `index.html` in a web browser
3. **Login** with default credentials:
   - Username: `admin`
   - Password: `123`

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

1. Login at `login.html`
2. Access dashboard to view statistics
3. Manage scholarships, applications, and applicants
4. Generate reports

### Student Portal

1. Register at `student-register.html`
2. Login at `student-login.html`
3. View available scholarships
4. Submit applications
5. Upload required documents
6. Track application status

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

## Deployment to GitHub Pages

1. Push this repository to GitHub
2. Go to repository Settings → Pages
3. Select source branch (usually `main`)
4. Your site will be available at `https://username.github.io/repository-name/`

## Development

No build process required. Simply:
1. Edit HTML/CSS/JS files
2. Refresh browser to see changes
3. Data persists in IndexedDB

## Troubleshooting

**Data not persisting?**
- Check browser IndexedDB support
- Clear browser cache and try again
- Check browser console for errors

**Login not working?**
- Ensure `js/database.js` and `js/api.js` are loaded
- Check browser console for errors
- Try clearing browser storage and refreshing

**Page not loading?**
- Ensure all script files are in correct paths
- Check browser console for 404 errors
- Verify HTML file structure

## License

This project is open source and available for educational purposes.

## Support

For issues or questions, check the browser console for error messages. All data is stored locally in IndexedDB and can be inspected using browser developer tools.

---

**Note**: This is a client-side only application. All data is stored in the browser's IndexedDB. Clearing browser data will remove all stored information.
