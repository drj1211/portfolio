export const siteData = {
  name: "Dhiraj Singh",
  title: "Senior Software Developer | React, Next.js & Flutter | Node.js, FastAPI & GenAI",
  email: "dhirajraghunathsingh@gmail.com",
  phone: ["+917004896567", "+919199952277"],
  cvLink: "https://drive.google.com/file/d/1MBGnLj21dZJOobhPqicOKlMQVXVmyMBq/view?usp=drive_link",

  tagline: "I ship apps people actually use.",
  intro:
    "Senior Software Developer, 4+ years across Flutter, React, Next.js, Node.js and FastAPI, now wiring GenAI features into production apps.",

  sections: [
    { id: "intro", label: "Introduction" },
    { id: "about", label: "About" },
    { id: "skills", label: "Skills" },
    { id: "work", label: "Selected work" },
    { id: "process", label: "Process" },
    { id: "contact", label: "Contact" },
  ],

  location: "India",
  socials: [
    { label: "GitHub", href: "https://github.com/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/" },
  ],

  skillGroups: [
    { title: "Mobile", level: "Flutter, Dart, Kotlin, Swift", detail: "Cross-platform apps shipped to Android and iOS, BLoC / Provider / GetX state management, Play Billing and OTP auth flows." },
    { title: "Web", level: "React, Next.js, TypeScript", detail: "Production web apps and Flutter Web builds with Tailwind CSS, clean component architecture and responsive layouts." },
    { title: "Backend", level: "Node.js, FastAPI, Python", detail: "REST APIs, MySQL and MongoDB data layers, Firebase, and Odoo (ERP) customisation." },
    { title: "GenAI", level: "LLM, RAG, Gemini API", detail: "Voice and vision pipelines with ASR, OCR, Qdrant vector search and LLM-driven assistants inside client products." },
    { title: "Realtime & hardware", level: "WebRTC, WebSocket, BLE", detail: "In-app calling, live feeds and Bluetooth hardware integrations in production apps." },
    { title: "Delivery", level: "CI/CD, Git, Agile", detail: "Code reviews, mentoring juniors, unit and integration testing, and acting as the technical liaison with clients, design, backend and QA." },
  ],

  services: [
    { title: "Mobile apps", text: "Flutter apps for Android and iOS, from first screen to store release: billing, scanning, voice input, in-app calls, subscriptions." },
    { title: "Web products", text: "React and Next.js frontends and Flutter Web builds with clean architecture, fast loads and responsive layouts." },
    { title: "Backend & ERP", text: "Node.js and FastAPI services, REST APIs, database design, and Odoo customisation that keeps the business side in sync." },
    { title: "GenAI features", text: "LLM chat, RAG over your own data with Qdrant, speech and OCR pipelines, and Gemini-powered assistants shipped inside real products." },
    { title: "Realtime & devices", text: "WebRTC calling, WebSocket feeds and Bluetooth BLE integrations where latency and reliability matter." },
    { title: "Consulting", text: "Requirement analysis, solution architecture, code reviews and mentoring as part of client engagements." },
  ],

  process: [
    { step: "Define", text: "Pin down the one user problem, the platforms, and how success will be measured." },
    { step: "Prototype", text: "Build the riskiest piece first, a working demo over slides." },
    { step: "Build", text: "Clean architecture, tests and CI from day one, with weekly demos to the client." },
    { step: "Ship & iterate", text: "Release, watch crashes and metrics, and improve from real usage." },
  ],

  summary: [
    "4+ years of hands-on experience in building scalable cross-platform mobile apps and full-stack web products using Flutter, React, Next.js, Node.js, FastAPI & Python.",
    "Started in Flutter, now working across the full stack — React and Node.js on the web side, FastAPI and Odoo (ERP) on the backend — with recent hands-on work integrating GenAI features (LLM-driven voice and vision) into production apps.",
    "Extensive expertise in web development with React & Next.js, mobile development with Flutter, Dart & Kotlin, and backend services with Node.js, FastAPI & Python.",
    "Strong experience integrating REST APIs, WebSocket/WebRTC real-time communication, and Bluetooth BLE hardware into production apps.",
    "Hands-on GenAI experience — LLM integration, RAG with Qdrant (vector DB), ASR, OCR, and the Gemini API — building voice and vision pipelines for client products.",
    "Mentored junior developers, ran code reviews, and acted as the main technical liaison between clients, designers, backend, and QA.",
    "Proficient in using CI/CD pipelines, unit and integration testing, and version control systems (Git) to ensure code quality and faster deployments.",
    "Involved in client interactions, requirement analysis, and solution architecture as a part of consulting engagements.",
  ],

  experience: [
    {
      company: "Antino Labs Pvt. Ltd.",
      role: "Senior Software Developer",
      period: "July 2026 to Present",
      isCurrent: true,
    },
    {
      company: "NSight Consulting Pvt. Ltd.",
      role: "Sr. Associate Consultant",
      period: "July 2024 to June 2026",
      isCurrent: false,
    },
    {
      company: "Oodles Technology Pvt. Ltd.",
      role: "Associate Consultant",
      period: "July 2023 to July 2024",
      isCurrent: false,
    },
    {
      company: "Key Software Services Pvt. Ltd.",
      role: "Junior Software Developer",
      period: "May 2022 to June 2023",
      isCurrent: false,
    },
  ],

  expertise: [
    { title: "Unique Ideas", icon: "lightbulb" },
    { title: "AI Based", icon: "cpu" },
    { title: "User Experience", icon: "layout" },
    { title: "App Development", icon: "smartphone" },
    { title: "Web Development", icon: "globe" },
  ],

  projects: [
    {
      title: "AAP Ka App",
      subtitle: "Community Engagement & Volunteer Management Platform",
      category: "App Development",
      platform: "Android & iOS",
      date: "Feb 19, 2026",
      slug: "aap-ka-app",
      color: "#6d5bff",
      image: "/projects/aap-ka-app.webp",
      description:
        "AAP Ka App is a comprehensive community engagement and volunteer management platform developed using Flutter. The application centralizes communication, task coordination, social interaction, and organizational visibility into one scalable and secure mobile solution. Designed to strengthen collaboration within large community networks, the app enables members to stay connected, informed, and actively involved.",
      features: [
        {
          title: "Banners & Events",
          icon: "megaphone",
          items: [
            "Real-time announcements and organizational updates",
            "Event listings with participation details",
            "Keeps members informed and engaged",
          ],
        },
        {
          title: "Social Wall",
          icon: "share",
          items: [
            "Create and share posts (text, images, videos, documents)",
            "Like, comment, and interact in real time",
            "Dynamic community-driven content feed",
          ],
        },
        {
          title: "Reels Stream",
          icon: "film",
          items: [
            "Short-form vertical video streaming similar to Instagram",
            "Smooth scrollable video feed",
            "Optimized media loading and playback",
            "Boosts user engagement and participation",
          ],
        },
        {
          title: "Built-in Call Facility",
          icon: "phone",
          items: [
            "Direct in-app calling between members",
            "Seamless communication without leaving the platform",
            "Enables faster coordination and real-time discussions",
            "Strengthens internal connectivity across teams",
          ],
        },
        {
          title: "Task Management",
          icon: "check-square",
          items: [
            "View assigned tasks with deadlines",
            "Submit task updates directly from the app",
            "Track progress and completion status",
            "Improves accountability and workflow transparency",
          ],
        },
        {
          title: "User Profile",
          icon: "user",
          items: [
            "Manage personal information and assigned role",
            "Control profile visibility within the organization",
            "Activity tracking and participation history",
          ],
        },
        {
          title: "Organization Tree (Sangathan Tree)",
          icon: "git-branch",
          items: [
            "Visual representation of the organizational hierarchy",
            "Easy navigation across roles and reporting levels",
            "Enhances structural clarity within the network",
          ],
        },
        {
          title: "Help & Support",
          icon: "help-circle",
          items: [
            "Raise and track support tickets",
            "Generate support tokens for issue resolution",
            "Built-in support workflow for smooth assistance",
          ],
        },
        {
          title: "Secure OTP-Based Login",
          icon: "lock",
          items: [
            "Fast and secure authentication using OTP verification",
            "Ensures safe and verified member access",
          ],
        },
      ],
      techHighlights: [
        "Developed using Flutter with scalable and modular architecture",
        "Real-time data synchronization for social feed and tasks",
        "Optimized video streaming for reels functionality",
        "Integrated in-app call functionality for seamless communication",
        "Secure OTP authentication system",
        "Clean state management and performance optimization",
        "Designed to support large community user bases",
      ],
      impact: [
        "Strengthens internal communication within large organizations",
        "Improves volunteer coordination and task execution",
        "Enhances engagement through social feed and reels",
        "Enables real-time collaboration via in-app calling",
        "Provides a secure, scalable, and unified digital ecosystem",
      ],
    },
    {
      title: "Kuberha",
      subtitle: "Smart Retail Billing & Inventory Automation",
      category: "App Development",
      platform: "Android & iOS",
      date: "Sep 5, 2025",
      slug: "kuberha",
      color: "#ff5b8d",
      image: "/projects/kuberha.webp",
      description:
        "Kuberha is a modern retail automation platform built using Flutter, designed to simplify billing, cataloging, and inventory management for small and mid-sized retailers. The application leverages voice-based inputs, product scanning, and image-based invoice processing to digitize traditional retail workflows and improve operational efficiency.",
      features: [
        {
          title: "Billing Through Product Scanning",
          icon: "scan",
          items: [
            "Barcode-based product scanning for instant billing",
            "Automatic product mapping with price and stock",
            "Real-time inventory deduction during checkout",
            "Fast and accurate invoice generation",
          ],
        },
        {
          title: "Billing Through Audio Input",
          icon: "mic",
          items: [
            "Voice-driven billing for hands-free operations",
            "Add products and quantities using speech commands",
            "Optimized for busy retail environments",
            "Reduces dependency on manual typing",
          ],
        },
        {
          title: "Purchase Bill via Image Upload",
          icon: "camera",
          items: [
            "Upload or scan supplier invoices directly in the app",
            "Extract product details from purchase bills",
            "Automatically update inventory records",
            "Speeds up bulk stock entry and reconciliation",
          ],
        },
        {
          title: "System Capabilities",
          icon: "settings",
          items: [
            "Real-time inventory tracking and stock updates",
            "Automated catalog management",
            "Secure digital invoice generation",
            "Sales and purchase record management",
            "Optimized performance for high-transaction retail counters",
            "Responsive UI built entirely with Flutter",
          ],
        },
      ],
      techHighlights: [
        "Developed using Flutter with scalable architecture",
        "Clean modular structure for maintainability",
        "Efficient state management for real-time billing updates",
        "Integrated barcode scanning, voice input, and image processing modules",
        "Performance optimization for fast billing flow",
        "Structured database handling for products and suppliers",
      ],
      impact: [
        "Improves time efficiency with faster billing",
        "Reduces human errors in sales and stock entries",
        "Ensures real-time inventory accuracy",
        "Empowers traditional retailers with modern digital tools",
        "Enables smarter, automated retail operations",
      ],
    },
    {
      title: "Casa Carigar",
      subtitle: "AI-Enhanced Craft & Design Platform",
      category: "Web Development",
      platform: "Web (Flutter Web)",
      date: "Feb 20, 2026",
      slug: "casa-carigar",
      color: "#5bffc2",
      description:
        "Casa Carigar is a modern digital platform that blends long-form Indian craftsmanship with contemporary technology, systems, and design thinking. Built using Flutter Web, the platform combines elegant UI design with AI-powered features to create an interactive and immersive user experience for workshops, artisans, and design studios.",
      features: [
        {
          title: "AI Chat Integration",
          icon: "message-circle",
          items: [
            "Interactive AI-powered chat assistant",
            "Helps users explore collections, materials, and design philosophies",
            "Provides product recommendations and craft-related insights",
            "Enhances customer engagement and guided discovery",
          ],
        },
        {
          title: "AI Image Generation",
          icon: "image",
          items: [
            "Generates creative design visuals based on user prompts",
            "Allows experimentation with styles, finishes, and decor themes",
            "Supports inspiration discovery for home styling",
            "Enables modern visualization for traditional craftsmanship",
          ],
        },
        {
          title: "Dynamic Image Switching",
          icon: "layers",
          items: [
            "Real-time image switching for product previews",
            "Variant-based rendering (materials, textures, finishes)",
            "Smooth animations for immersive browsing",
            "Optimized performance for web responsiveness",
          ],
        },
        {
          title: "Modern Craft Showcase",
          icon: "palette",
          items: [
            "Clean, minimal, premium UI",
            "Structured product storytelling approach",
            "Focus on heritage, material sourcing, and craftsmanship journey",
            "Scalable content architecture for workshops and studios",
          ],
        },
      ],
      techHighlights: [
        "Built entirely using Flutter Web for cross-platform scalability",
        "Modular architecture for reusable UI components",
        "Integrated AI APIs for chat and image generation",
        "Implemented real-time image rendering logic",
        "Responsive layout optimized for desktop and tablet",
        "Performance optimization for fast loading and smooth transitions",
        "Clean state management for dynamic content updates",
      ],
      impact: [
        "Digitally elevates Indian craftsmanship with modern UX",
        "Bridges tradition with technology-driven storytelling",
        "Enhances customer engagement through interactive AI features",
        "Enables workshops and makers to present their work globally",
        "Creates a premium digital presence aligned with high-end design brands",
      ],
    },
    {
      title: "CrystalEyes",
      subtitle: "Crystal Identification & Ethical Marketplace App",
      category: "App Development",
      platform: "Android",
      date: "Dec 20, 2023",
      slug: "crystaleyes",
      color: "#ffc75b",
      description:
        "CrystalEase is a crystal identification and collection management mobile application designed for crystal enthusiasts, collectors, and conscious buyers. The app combines identification tools, an extensive crystal knowledge base, ethical sourcing awareness, and premium in-app features into one seamless digital experience.",
      features: [
        {
          title: "Crystal Identification",
          icon: "search",
          items: [
            "Users can capture or upload crystal images for identification",
            "Fast and user-friendly recognition process",
            "Designed for both beginners and experienced collectors",
          ],
        },
        {
          title: "Crystal Guide Database",
          icon: "book-open",
          items: [
            "Extensive and well-structured crystal information library",
            "Includes properties, origins, usage details, and care instructions",
            "Easy search and categorized browsing experience",
          ],
        },
        {
          title: "Personal Collection Management",
          icon: "archive",
          items: [
            "Save identified crystals into personalized collections",
            "Categorize, edit, and maintain inventory records",
            "Add notes and details to each saved crystal",
          ],
        },
        {
          title: "Ethical Marketplace & Community",
          icon: "globe",
          items: [
            "Directory of sellers focused on responsible sourcing",
            "Encourages transparency and sustainable purchasing",
            "Supports small creators and ethical businesses",
          ],
        },
        {
          title: "In-App Purchase Integration",
          icon: "credit-card",
          items: [
            "Unlimited crystal identifications for premium users",
            "Access to extended crystal database content",
            "Expanded collection storage and ad-free experience",
            "Integrated Google Play Billing with secure purchase flow",
            "Managed subscription lifecycle (activation, renewal, cancellation)",
          ],
        },
      ],
      techHighlights: [
        "Developed using Flutter with scalable architecture",
        "Clean modular code structure",
        "API integration for content and image processing",
        "Efficient state management for smooth UI updates",
        "Secure in-app purchase handling",
        "Optimized performance for media handling",
        "Responsive UI across various Android devices",
      ],
      impact: [
        "Simplifies crystal identification and learning",
        "Promotes ethical sourcing within the crystal industry",
        "Helps users digitally organize and track their collections",
        "Supports sustainable revenue through subscription-based premium access",
        "Built with a scalable foundation for future community and marketplace expansion",
      ],
    },
    {
      title: "Shoorah",
      subtitle: "Mental Health & Wellbeing Platform",
      category: "App Development",
      platform: "Android, iOS & Web",
      date: "May 1, 2024",
      slug: "shoorah",
      color: "#5bc2ff",
      links: {
        website: "https://www.shoorah.io",
      },
      description:
        "Shoorah is a comprehensive mental health and well-being platform designed to support both individuals and businesses in improving their mental wellness through accessible, personalised, and scientifically-backed tools. The platform empowers users to enhance their emotional health, build resilience, and foster positive lifestyle habits.",
      features: [
        {
          title: "AI-Powered Therapy",
          icon: "cpu",
          items: [
            "24/7 confidential support via AI-driven chat and voice sessions",
            "Helps users manage emotional challenges anytime",
          ],
        },
        {
          title: "Premium Employee Assistance Program (PEAP)",
          icon: "users",
          items: [
            "On-demand therapy and live video sessions with mental health professionals",
            "Available for individuals and organisational teams",
          ],
        },
        {
          title: "Self-Assessment & Mood Tracking",
          icon: "activity",
          items: [
            "Guided self-assessment tests (including neurodivergent evaluations)",
            "Monitor trends in mood and sleep for better personal insight",
          ],
        },
        {
          title: "Well-Being Toolkit",
          icon: "heart",
          items: [
            "Guided meditations and breathwork sessions",
            "Journaling tools and rituals for daily mindfulness",
            "Restorative sleep sounds",
          ],
        },
        {
          title: "Shoorah Pods & Affirmation Burst",
          icon: "headphones",
          items: [
            "Bite-sized audio content for positivity",
            "Interactive, motivational activities for emotional growth",
          ],
        },
        {
          title: "Marketplace & Wellpoints",
          icon: "award",
          items: [
            "Rewards ecosystem where engagement earns points",
            "Points redeemable for services and expert consultations",
          ],
        },
      ],
      techHighlights: [
        "Cross-platform Flutter development for Android, iOS, and Web",
        "Advanced AI integration for therapy and support features",
        "Real-time mood tracking and data visualization",
        "Secure user data handling and privacy compliance",
        "Scalable architecture supporting individual and enterprise users",
        "Responsive and accessible UI design",
      ],
      impact: [
        "Makes mental well-being tools approachable for everyday use",
        "Helps organisations improve employee engagement and reduce absenteeism",
        "Integrates advanced AI support with personalised mental health tracking",
        "Balances interactive self-care tools with expert support services",
        "Delivers an intuitive, scalable user experience",
      ],
    },
    {
      title: "My Mandi",
      subtitle: "Hyperlocal Commerce Platform for Tier 2 & Tier 3 India",
      category: "App Development",
      platform: "Android, iOS & Web (B2C, B2B, WMS)",
      date: "Jan 14, 2025",
      slug: "mymandi",
      color: "#ff8b5b",
      description:
        "MyMandi is a hyperlocal commerce platform transforming how Tier 2 and Tier 3 cities in India discover and purchase products. By leveraging trusted neighborhood kirana stores as fulfillment hubs, MyMandi ensures fast, reliable delivery — often within 24 hours — while expanding product access beyond what local shelves traditionally offer.",
      features: [
        {
          title: "Hyperlocal Fulfillment Model",
          icon: "package",
          items: [
            "Local kirana stores act as last-mile delivery and pickup partners",
            "Fast and cost-efficient distribution",
            "Under-24-hour delivery promise",
          ],
        },
        {
          title: "QR-Driven Commerce",
          icon: "maximize",
          items: [
            "QR technology connects offline retail with digital product catalog",
            "Simple mobile ordering experience",
            "Secure payment and order tracking",
          ],
        },
        {
          title: "B2C Shopping Experience",
          icon: "shopping-cart",
          items: [
            "Access to premium, niche, and branded products",
            "Expanded catalog beyond local store inventory",
            "Brings metro-level shopping to smaller cities",
          ],
        },
        {
          title: "B2B Retailer Enablement",
          icon: "briefcase",
          items: [
            "Converts kirana stores into micro-distribution centers",
            "Provides retailers with access to a broader product network",
            "Increases revenue streams for small businesses",
          ],
        },
        {
          title: "Brand Expansion & Analytics",
          icon: "trending-up",
          items: [
            "Enables brands to penetrate deep rural and semi-urban markets",
            "Tracks product trends in Tier 2 & Tier 3 markets",
            "Predictive stocking and demand planning",
            "Regional consumer behavior insights",
          ],
        },
        {
          title: "Supply Chain Optimization",
          icon: "truck",
          items: [
            "Distributed fulfillment model lowers logistics costs",
            "Inventory-light approach for retailers",
            "Faster demand aggregation and replenishment cycles",
          ],
        },
      ],
      techHighlights: [
        "Flutter-based frontend development across B2C, B2B, and WMS apps",
        "Integrated APIs for product catalog, cart, checkout, and order management",
        "Scalable BLoC-based architecture",
        "Real-time cart updates and pricing logic",
        "Optimized app performance for low-network zones",
        "Built retailer onboarding and QR scanning modules",
        "Developed order tracking and address management systems",
      ],
      impact: [
        "Democratizes access to products in underserved regions",
        "Strengthens local economies by empowering kirana stores",
        "Reduces delivery friction in smaller cities",
        "Creates a sustainable digital retail ecosystem",
        "Drives inclusive growth across India's non-metro markets",
      ],
    },
  ],

  stats: [
    { value: 4, suffix: "+", label: "Years of experience" },
    { value: 15, suffix: "+", label: "Applications Built" },
    { value: 6, suffix: "+", label: "Live Apps" },
  ],

  testimonials: [
    {
      text: "The app delivered was fast, elegant, and pixel-perfect across platforms. The backend integration was seamless, and overall performance exceeded our expectations.",
      author: "Client Review",
    },
    {
      text: "A strong full-stack engineer who delivers end-to-end — from clean mobile UIs to robust backend APIs. Reliable and detail-oriented.",
      author: "Team Feedback",
    },
  ],

  skills: [
    "Flutter",
    "Dart",
    "Kotlin",
    "Swift",
    "React",
    "Next.js",
    "TypeScript",
    "Node.js",
    "FastAPI",
    "Python",
    "Odoo (ERP)",
    "REST APIs",
    "LLM Integration",
    "RAG",
    "Qdrant",
    "ASR",
    "OCR",
    "Gemini API",
    "WebRTC",
    "WebSocket",
    "Bluetooth BLE",
    "MySQL",
    "MongoDB",
    "Firebase",
    "Tailwind CSS",
    "BLoC",
    "Provider",
    "GetX",
    "CI/CD",
    "Git",
    "Clean Architecture",
    "Agile",
  ],
} as const;
