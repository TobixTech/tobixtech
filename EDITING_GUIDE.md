# TobixTech Website - Code Editing Guide

This guide will help you understand and modify the TobixTech website code easily.

## 🏗️ Project Structure

\`\`\`
tobix-tech-portfolio/
├── app/                          # Next.js App Router pages
│   ├── courses/                  # Course-related pages
│   │   ├── [courseId]/          # Dynamic course pages
│   │   │   ├── page.tsx         # Course PIN entry page
│   │   │   └── content/         # Protected course content
│   │   │       └── page.tsx     # Course tutorial content
│   │   └── page.tsx             # All courses listing
│   ├── api/                     # API routes
│   │   └── validate-pin/        # PIN validation endpoint
│   ├── globals.css              # Global styles and animations
│   ├── layout.tsx               # Root layout with theme provider
│   └── page.tsx                 # Homepage
├── components/                   # Reusable components
│   ├── ui/                      # shadcn/ui components
│   ├── navigation.tsx           # Main navigation with dropdowns
│   ├── theme-toggle.tsx         # Dark/light mode toggle
│   ├── module-survey.tsx        # Course survey component
│   └── footer.tsx               # Website footer
├── middleware.ts                # Route protection middleware
└── styles/globals.css           # Additional global styles
\`\`\`

## 🎨 Customizing the Design

### Colors and Branding
Edit `app/globals.css` to change the color scheme:

\`\`\`css
:root {
  --primary: 221.2 83.2% 53.3%;     /* Main blue color */
  --secondary: 210 40% 96%;          /* Light gray */
  --accent: 210 40% 96%;             /* Accent color */
}
\`\`\`

### Logo and Brand Name
In `components/navigation.tsx`, find this line:
\`\`\`tsx
<Link href="/" className="text-2xl font-bold text-blue-500">
  Tobix<span className="text-slate-800 dark:text-white">Tech</span>
</Link>
\`\`\`

Change "Tobix" and "Tech" to your brand name.

## 📚 Managing Courses

### Adding New Courses

1. **Add course data** in `app/courses/[courseId]/page.tsx`:
\`\`\`tsx
const courseData = {
  "your-new-course": {
    title: "Your Course Title",
    description: "Course description",
    price: "$99",
    modules: [
      "Module 1 Name",
      "Module 2 Name",
      // ... more modules
    ],
  },
}
\`\`\`

2. **Add PINs** in `app/api/validate-pin/route.ts`:
\`\`\`tsx
const COURSE_PINS = {
  "your-new-course": ["12345", "67890", "11111"],
}
\`\`\`

3. **Create content page** at `app/courses/your-new-course/content/page.tsx`
   - Copy an existing course content file
   - Update the modules array with your content
   - Modify the survey questions

### Editing Course Content

Each course content file has this structure:
\`\`\`tsx
const modules = [
  {
    id: 1,
    title: "Module Title",
    content: {
      title: "Learning Title",
      description: "What students will learn",
      learningObjectives: ["Objective 1", "Objective 2"],
      steps: [
        {
          title: "Step Title",
          content: "Step content explanation",
          tips: "Pro tip for this step"
        }
      ]
    },
    survey: [
      {
        question: "Your question?",
        options: ["Option 1", "Option 2", "Option 3", "Option 4"],
        correct: 1 // Index of correct answer (0-based)
      }
    ]
  }
]
\`\`\`

## 🔒 Security and Access Control

### How PIN Protection Works

1. **Middleware** (`middleware.ts`) checks if users try to access `/courses/*/content`
2. **Cookie validation** - Users need a valid cookie to access content
3. **PIN validation** - API route validates PINs and sets secure cookies

### Changing PINs

Edit `app/api/validate-pin/route.ts`:
\`\`\`tsx
const COURSE_PINS = {
  "course-id": ["new-pin-1", "new-pin-2", "new-pin-3"],
}
\`\`\`

## 🎭 Animations and Effects

### Navigation Animations
In `components/navigation.tsx`, dropdown animations are controlled by:
\`\`\`tsx
className={`transition-all duration-300 transform ${
  activeDropdown === item.label
    ? "opacity-100 translate-y-0 scale-100 visible"
    : "opacity-0 -translate-y-2 scale-95 invisible"
}`}
\`\`\`

### Custom Animations
Add new animations in `app/globals.css`:
\`\`\`css
@keyframes yourAnimation {
  from { /* start state */ }
  to { /* end state */ }
}

.animate-yourAnimation {
  animation: yourAnimation 0.3s ease-out forwards;
}
\`\`\`

## 🌙 Theme System

### Theme Toggle
The theme toggle in `components/theme-toggle.tsx` uses `next-themes`:
- Automatically detects system preference
- Persists user choice in localStorage
- Provides smooth transitions between themes

### Adding Theme-Aware Styles
\`\`\`tsx
className="bg-white dark:bg-slate-800 text-black dark:text-white"
\`\`\`

## 📱 Responsive Design

### Breakpoints
- `sm:` - 640px and up
- `md:` - 768px and up  
- `lg:` - 1024px and up
- `xl:` - 1280px and up

### Mobile Navigation
Mobile menu animations in `components/navigation.tsx`:
\`\`\`tsx
className={`transform transition-all duration-300 ${
  isOpen ? "translate-x-0 opacity-100" : "-translate-x-4 opacity-0"
}`}
\`\`\`

## 🔧 Common Modifications

### Adding New Navigation Items
In `components/navigation.tsx`:
\`\`\`tsx
const navItems = [
  {
    href: "/your-page",
    label: "Your Page",
    icon: YourIcon, // Import from lucide-react
    dropdown: [ // Optional dropdown
      { href: "/sub-page", label: "Sub Page" }
    ]
  }
]
\`\`\`

### Changing Contact Information
Update email addresses in course pages:
\`\`\`tsx
onClick={() => window.open("mailto:your-email@gmail.com?subject=Course PIN Request", "_blank")}
\`\`\`

### Modifying Survey Pass Rate
In course content files, change the pass rate:
\`\`\`tsx
const passed = score >= Math.ceil(module.survey.length * 0.8) // 80% to pass
\`\`\`

## 🚀 Deployment

Commit to main or merge a reviewed pull request. Cloudflare runs the checks and deploys successful website builds. See [the deployment guide](docs/operations/github-to-cloudflare.md) for the live revision, environment settings and rollback steps. The [mobile projects](mobile/README.md) are released separately.

## 🐛 Troubleshooting

### Common Issues

1. **Theme not working**: Check if `ThemeProvider` is properly wrapped in `layout.tsx`
2. **Animations not smooth**: Ensure Tailwind CSS is properly configured
3. **Course access issues**: Check middleware configuration and cookie settings
4. **Mobile menu not working**: Verify state management in navigation component

### Debug Tips
- Use browser dev tools to inspect elements
- Check console for JavaScript errors
- Verify API responses in Network tab
- Test responsive design with device simulation

## 📞 Getting Help

If you need help with modifications:
1. Check this guide first
2. Look at existing code patterns
3. Test changes in development before deploying
4. Keep backups of working code

Remember: Always test your changes thoroughly before deploying to production!
