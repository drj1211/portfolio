"use client";

import { motion, useMotionValue, useSpring, useTransform, animate } from "framer-motion";
import { siteData } from "@/lib/data";
import { useEffect, useRef, useState, useCallback } from "react";
import { SparkleEffect } from "./SparkleEffect";

const orbs = [
  { color: "#f72585", size: 500, x: "20%", y: "20%", delay: 0 },
  { color: "#7c3aed", size: 600, x: "70%", y: "30%", delay: 5 },
  { color: "#06d6a0", size: 450, x: "50%", y: "70%", delay: 10 },
  { color: "#fb8500", size: 350, x: "80%", y: "80%", delay: 7 },
  { color: "#3a0ca3", size: 500, x: "10%", y: "60%", delay: 3 },
];

interface FloatingShape {
  id: number;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
}

function generateShapes(): FloatingShape[] {
  return Array.from({ length: 20 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 6 + 2,
    duration: Math.random() * 8 + 6,
    delay: Math.random() * 4,
  }));
}

const letterVariants = {
  hidden: { opacity: 0, y: 80, rotateX: -90, filter: "blur(8px)" },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    rotateX: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.8,
      delay: 0.8 + i * 0.05,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  }),
};

function JitterLetter({ letter, index }: { letter: string; index: number }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useMotionValue(0);
  const [isHovered, setIsHovered] = useState(false);
  const jitterRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isHovered) {
      jitterRef.current = setInterval(() => {
        animate(x, (Math.random() - 0.5) * 6, { duration: 0.05, ease: "easeOut" as const });
        animate(y, (Math.random() - 0.5) * 6, { duration: 0.05, ease: "easeOut" as const });
        animate(rotate, (Math.random() - 0.5) * 8, { duration: 0.05, ease: "easeOut" as const });
      }, 50);
    } else {
      if (jitterRef.current) clearInterval(jitterRef.current);
      animate(x, 0, { duration: 0.3, ease: "easeOut" as const });
      animate(y, 0, { duration: 0.3, ease: "easeOut" as const });
      animate(rotate, 0, { duration: 0.3, ease: "easeOut" as const });
    }
    return () => {
      if (jitterRef.current) clearInterval(jitterRef.current);
    };
  }, [isHovered, x, y, rotate]);

  if (letter === " ") {
    return <span>&nbsp;</span>;
  }

  return (
    <motion.span
      custom={index}
      variants={letterVariants}
      initial="hidden"
      animate="visible"
      className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl xl:text-9xl font-bold gradient-text-hero inline-block cursor-default"
      style={{
        x,
        y,
        rotate,
        transformStyle: "preserve-3d",
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {letter}
    </motion.span>
  );
}

const codeSnippets = [
  `export default function Home() {
  const [data, setData] = useState([]);
  useEffect(() => {
    fetch('/api/projects')
      .then(res => res.json())
      .then(setData);
  }, []);
  return <Dashboard data={data} />;
}`,
  `async function GET(req: Request) {
  const session = await getSession();
  const users = await prisma.user
    .findMany({
      where: { active: true },
      include: { posts: true },
    });
  return NextResponse.json(users);
}`,
  `class MyApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: HomePage(),
    );
  }
}`,
  `app.post('/api/auth', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
  );
  res.json({ token });
});`,
  `interface ApiResponse<T> {
  data: T;
  status: 'success' | 'error';
  message?: string;
}

async function fetchData<T>(
  url: string
): Promise<ApiResponse<T>> {
  const res = await fetch(url);
  return res.json();
}`,
  `@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json()
    features = preprocess(data['input'])
    result = model.predict(features)
    return jsonify({
        'prediction': result.tolist(),
        'confidence': 0.95
    })`,
  `suspend fun getUsers(): List<User> {
  return withContext(Dispatchers.IO) {
    val response = apiService
      .getUsers(auth = token)
    response.body()?.map {
      it.toDomainModel()
    } ?: emptyList()
  }
}`,
  `BlocProvider<AuthBloc>(
  create: (_) => AuthBloc(
    repository: authRepo,
  )..add(CheckAuth()),
  child: const AppView(),
)`,
];

function FloatingCodeSnippet() {
  const [snippetIdx, setSnippetIdx] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(true);

  const typeCode = useCallback(() => {
    const snippet = codeSnippets[snippetIdx];
    let charIdx = 0;
    setIsTyping(true);
    setDisplayedText("");

    const typeInterval = setInterval(() => {
      charIdx++;
      setDisplayedText(snippet.slice(0, charIdx));

      if (charIdx >= snippet.length) {
        clearInterval(typeInterval);
        setIsTyping(false);

        setTimeout(() => {
          setSnippetIdx((prev) => (prev + 1) % codeSnippets.length);
        }, 2000);
      }
    }, 35);

    return () => clearInterval(typeInterval);
  }, [snippetIdx]);

  useEffect(() => {
    const cleanup = typeCode();
    return cleanup;
  }, [typeCode]);

  return (
    <motion.div
      initial={{ opacity: 0, x: 60, rotate: 3 }}
      animate={{ opacity: 1, x: 0, rotate: 3 }}
      transition={{ duration: 1, delay: 2.5 }}
      className="hidden md:block absolute right-[2%] top-[18%] w-[280px] lg:w-[320px] z-10"
    >
      <motion.div
        animate={{ y: [0, -12, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="relative p-5 rounded-2xl glass glow-box overflow-hidden"
        style={{ transform: "rotate(3deg)" }}
      >
        <div className="absolute top-3 left-4 flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-accent-pink/60" />
          <div className="w-2.5 h-2.5 rounded-full bg-accent-orange/60" />
          <div className="w-2.5 h-2.5 rounded-full bg-accent-green/60" />
        </div>
        <div className="mt-5 font-mono text-[10px] leading-relaxed whitespace-pre text-accent-light/70 overflow-hidden">
          {displayedText}
          {isTyping && (
            <motion.span
              animate={{ opacity: [1, 0] }}
              transition={{ duration: 0.6, repeat: Infinity }}
              className="text-accent-pink"
            >
              |
            </motion.span>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

const orbitTechIcons = [
  {
    name: "React",
    color: "#61dafb",
    radius: 82,
    duration: 12,
    size: 22,
    svg: (
      <svg viewBox="-11.5 -10.232 23 20.463" fill="none">
        <circle r="2.05" fill="#61dafb" />
        <g stroke="#61dafb" strokeWidth="1" fill="none">
          <ellipse rx="11" ry="4.2" />
          <ellipse rx="11" ry="4.2" transform="rotate(60)" />
          <ellipse rx="11" ry="4.2" transform="rotate(120)" />
        </g>
      </svg>
    ),
  },
  {
    name: "Flutter",
    color: "#02569B",
    radius: 82,
    duration: 12,
    size: 22,
    svg: (
      <svg viewBox="0 0 24 24" fill="#54C5F8">
        <path d="M14.314 0L2.3 12 6 15.7 21.684 0h-7.37zm0 11.066L7.758 17.6l3.7 3.7 10.228-10.228h-7.37z" />
      </svg>
    ),
  },
  {
    name: "TypeScript",
    color: "#3178C6",
    radius: 82,
    duration: 12,
    size: 20,
    svg: (
      <svg viewBox="0 0 24 24" fill="#3178C6">
        <path d="M1.125 0C.502 0 0 .502 0 1.125v21.75C0 23.498.502 24 1.125 24h21.75c.623 0 1.125-.502 1.125-1.125V1.125C24 .502 23.498 0 22.875 0zm17.363 9.75c.612 0 1.154.037 1.627.111a6.38 6.38 0 0 1 1.306.34v2.458a3.95 3.95 0 0 0-.643-.361 5.093 5.093 0 0 0-.717-.26 5.453 5.453 0 0 0-1.426-.2c-.3 0-.573.028-.819.086a2.1 2.1 0 0 0-.623.242c-.17.104-.3.229-.393.374a.888.888 0 0 0-.14.49c0 .196.053.373.156.529.104.156.252.304.443.444s.423.276.696.41c.273.135.582.274.926.416.47.197.892.407 1.266.628.374.222.695.473.963.753.268.279.472.598.614.957.142.359.214.776.214 1.253 0 .657-.125 1.21-.373 1.656a3.033 3.033 0 0 1-1.012 1.085 4.38 4.38 0 0 1-1.487.596c-.566.12-1.163.18-1.79.18a9.916 9.916 0 0 1-1.84-.164 5.544 5.544 0 0 1-1.512-.493v-2.63a5.033 5.033 0 0 0 3.237 1.2c.333 0 .624-.03.872-.09.249-.06.456-.144.623-.25.166-.108.29-.234.373-.38a1.023 1.023 0 0 0-.074-1.089 2.12 2.12 0 0 0-.537-.5 5.597 5.597 0 0 0-.807-.444 27.72 27.72 0 0 0-1.007-.436c-.918-.383-1.602-.852-2.053-1.405-.45-.553-.676-1.222-.676-2.005 0-.614.123-1.141.369-1.582.246-.441.58-.804 1.004-1.089a4.494 4.494 0 0 1 1.47-.629 7.536 7.536 0 0 1 1.77-.201zm-15.113.188h9.563v2.166H9.506v9.646H6.789v-9.646H3.375z" />
      </svg>
    ),
  },
  {
    name: "Next.js",
    color: "#ffffff",
    radius: 82,
    duration: 12,
    size: 22,
    svg: (
      <svg viewBox="0 0 24 24" fill="#ffffff">
        <path d="M11.572 0c-.176 0-.31.001-.358.007a19.76 19.76 0 0 1-.364.033C7.443.346 4.25 2.185 2.228 5.012a11.875 11.875 0 0 0-2.119 5.243c-.096.659-.108.854-.108 1.747s.012 1.089.108 1.748c.652 4.506 3.86 8.292 8.209 9.695.779.25 1.6.422 2.534.525.363.04 1.935.04 2.299 0 1.611-.178 2.977-.577 4.323-1.264.207-.106.247-.134.219-.158-.02-.013-.9-1.193-1.955-2.62l-1.919-2.592-2.404-3.558a338.739 338.739 0 0 0-2.422-3.556c-.009-.002-.018 1.579-.023 3.51-.007 3.38-.01 3.515-.052 3.595a.426.426 0 0 1-.206.214c-.075.037-.14.044-.495.044H7.81l-.108-.068a.438.438 0 0 1-.157-.171l-.05-.106.006-4.703.007-4.705.072-.092a.645.645 0 0 1 .174-.143c.096-.047.134-.051.54-.051.478 0 .558.018.682.154.035.038 1.337 1.999 2.895 4.361a10760.433 10760.433 0 0 0 4.735 7.17l1.9 2.879.096-.063a12.317 12.317 0 0 0 2.466-2.163 11.944 11.944 0 0 0 2.824-6.134c.096-.66.108-.854.108-1.748 0-.893-.012-1.088-.108-1.747-.652-4.506-3.86-8.292-8.208-9.695a12.597 12.597 0 0 0-2.499-.523A33.119 33.119 0 0 0 11.572 0zm4.069 7.217c.347 0 .408.005.486.047a.473.473 0 0 1 .237.277c.018.06.023 1.365.018 4.304l-.006 4.218-.744-1.14-.746-1.14v-3.066c0-1.982.01-3.097.023-3.15a.478.478 0 0 1 .233-.296c.096-.05.13-.054.5-.054z" />
      </svg>
    ),
  },
  {
    name: "Node.js",
    color: "#339933",
    radius: 82,
    duration: 12,
    size: 22,
    svg: (
      <svg viewBox="0 0 24 24" fill="#339933">
        <path d="M11.998 24c-.321 0-.641-.084-.922-.247l-2.936-1.737c-.438-.245-.224-.332-.08-.383.585-.203.703-.25 1.328-.604.065-.037.151-.023.218.017l2.256 1.339a.29.29 0 0 0 .272 0l8.795-5.076a.277.277 0 0 0 .134-.238V6.921a.28.28 0 0 0-.137-.242l-8.791-5.072a.278.278 0 0 0-.271 0L3.075 6.68a.284.284 0 0 0-.139.241v10.15a.27.27 0 0 0 .138.236l2.409 1.392c1.307.654 2.108-.116 2.108-.89V7.787c0-.142.114-.253.256-.253h1.115c.139 0 .255.112.255.253v10.021c0 1.745-.95 2.745-2.604 2.745-.508 0-.909 0-2.026-.551L2.28 18.675a1.857 1.857 0 0 1-.922-1.604V6.921c0-.659.353-1.275.922-1.603L11.075.242a1.925 1.925 0 0 1 1.846 0l8.794 5.076c.57.329.924.944.924 1.603v10.15a1.86 1.86 0 0 1-.924 1.604l-8.794 5.078c-.28.163-.6.247-.923.247z" />
      </svg>
    ),
  },
  {
    name: "Kotlin",
    color: "#7F52FF",
    radius: 82,
    duration: 12,
    size: 20,
    svg: (
      <svg viewBox="0 0 24 24" fill="url(#kotlinGrad)">
        <defs>
          <linearGradient id="kotlinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E44857" />
            <stop offset="50%" stopColor="#C711E1" />
            <stop offset="100%" stopColor="#7F52FF" />
          </linearGradient>
        </defs>
        <path d="M24 24H0V0h24L12 12z" />
      </svg>
    ),
  },
  {
    name: "Python",
    color: "#3776AB",
    radius: 82,
    duration: 12,
    size: 22,
    svg: (
      <svg viewBox="0 0 24 24" fill="#3776AB">
        <path d="M14.25.18l.9.2.73.26.59.3.45.32.34.34.25.34.16.33.1.3.04.26.02.2-.01.13V8.5l-.05.63-.13.55-.21.46-.26.38-.3.31-.33.25-.35.19-.35.14-.33.1-.3.07-.26.04-.21.02H8.77l-.69.05-.59.14-.5.22-.41.27-.33.32-.27.35-.2.36-.15.37-.1.35-.07.32-.04.27-.02.21v3.06H3.17l-.21-.03-.28-.07-.32-.12-.35-.18-.36-.26-.36-.36-.35-.46-.32-.59-.28-.73-.21-.88-.14-1.05-.05-1.23.06-1.22.16-1.04.24-.87.32-.71.36-.57.4-.44.42-.33.42-.24.4-.16.36-.1.32-.05.24-.01h.16l.06.01h8.16v-.83H6.18l-.01-2.75-.02-.37.05-.34.11-.31.17-.28.25-.26.31-.23.38-.2.44-.18.51-.15.58-.12.64-.1.71-.06.77-.04.84-.02 1.27.05zm-6.3 1.98l-.23.33-.08.41.08.41.23.34.33.22.41.09.41-.09.33-.22.23-.34.08-.41-.08-.41-.23-.33-.33-.22-.41-.09-.41.09zm13.09 3.95l.28.06.32.12.35.18.36.27.36.35.35.47.32.59.28.73.21.88.14 1.04.05 1.23-.06 1.23-.16 1.04-.24.86-.32.71-.36.57-.4.45-.42.33-.42.24-.4.16-.36.09-.32.05-.24.02-.16-.01h-8.22v.82h5.84l.01 2.76.02.36-.05.34-.11.31-.17.29-.25.25-.31.24-.38.2-.44.17-.51.15-.58.13-.64.09-.71.07-.77.04-.84.01-1.27-.04-1.07-.14-.9-.2-.73-.25-.59-.3-.45-.33-.34-.34-.25-.34-.16-.33-.1-.3-.04-.25-.02-.2.01-.13v-5.34l.05-.64.13-.54.21-.46.26-.38.3-.32.33-.24.35-.2.35-.14.33-.1.3-.06.26-.04.21-.02.13-.01h5.84l.69-.05.59-.14.5-.21.41-.28.33-.32.27-.35.2-.36.15-.36.1-.35.07-.32.04-.28.02-.21V6.07h2.09l.14.01zm-6.47 14.25l-.23.33-.08.41.08.41.23.33.33.23.41.08.41-.08.33-.23.23-.33.08-.41-.08-.41-.23-.33-.33-.23-.41-.08-.41.08z" />
      </svg>
    ),
  },
  {
    name: "Firebase",
    color: "#FFCA28",
    radius: 82,
    duration: 12,
    size: 20,
    svg: (
      <svg viewBox="0 0 24 24" fill="#FFCA28">
        <path d="M3.89 15.672L6.255.461A.542.542 0 0 1 7.27.288l2.543 4.771zm16.794 3.692l-2.25-13.999a.543.543 0 0 0-.919-.295L3.316 19.365l7.856 4.427a1.621 1.621 0 0 0 1.588 0zM14.3 7.147l-1.82-3.482a.542.542 0 0 0-.96 0L3.53 17.984z" />
      </svg>
    ),
  },
];

function JitterAvatar() {
  const jitterX = useMotionValue(0);
  const jitterY = useMotionValue(0);
  const jitterRotate = useMotionValue(0);
  const jitterScale = useMotionValue(1);
  const [isHovered, setIsHovered] = useState(false);
  const jitterRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const intensity = isHovered ? 1 : 0.4;
    const speed = isHovered ? 40 : 80;

    jitterRef.current = setInterval(() => {
      animate(jitterX, (Math.random() - 0.5) * 8 * intensity, { duration: 0.06, ease: "easeOut" as const });
      animate(jitterY, (Math.random() - 0.5) * 8 * intensity, { duration: 0.06, ease: "easeOut" as const });
      animate(jitterRotate, (Math.random() - 0.5) * 6 * intensity, { duration: 0.06, ease: "easeOut" as const });
      animate(jitterScale, 1 + (Math.random() - 0.5) * 0.04 * intensity, { duration: 0.06, ease: "easeOut" as const });
    }, speed);

    return () => {
      if (jitterRef.current) clearInterval(jitterRef.current);
    };
  }, [isHovered, jitterX, jitterY, jitterRotate, jitterScale]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.3 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1.2, delay: 0.5, type: "spring", stiffness: 80, damping: 12 }}
      className="hidden md:flex items-center justify-center mb-8"
    >
      <motion.div
        className="relative w-[240px] h-[240px] flex items-center justify-center cursor-pointer"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {[0, 1, 2].map((i) => (
          <motion.div
            key={`ring-${i}`}
            className="absolute rounded-full"
            style={{
              width: 140 + i * 24,
              height: 140 + i * 24,
              border: `1px solid`,
              borderColor: i === 0 ? "rgba(247,37,133,0.25)" : i === 1 ? "rgba(124,58,237,0.2)" : "rgba(6,214,160,0.15)",
            }}
            animate={{
              scale: [1, 1.1, 1],
              opacity: [0.4, 0.8, 0.4],
              rotate: i % 2 === 0 ? 360 : -360,
            }}
            transition={{
              scale: { duration: 2 + i * 0.5, repeat: Infinity, ease: "easeInOut", delay: i * 0.3 },
              opacity: { duration: 2 + i * 0.5, repeat: Infinity, ease: "easeInOut", delay: i * 0.3 },
              rotate: { duration: 12 + i * 4, repeat: Infinity, ease: "linear" },
            }}
          />
        ))}

        {orbitTechIcons.map((icon, idx) => {
          const angle = (idx / orbitTechIcons.length) * Math.PI * 2;
          const offsetX = Math.cos(angle) * icon.radius;
          const offsetY = Math.sin(angle) * icon.radius;
          const direction = idx % 2 === 0 ? 360 : -360;

          return (
            <motion.div
              key={icon.name}
              className="absolute"
              style={{ width: "100%", height: "100%", left: 0, top: 0 }}
              animate={{ rotate: direction }}
              transition={{ duration: icon.duration, repeat: Infinity, ease: "linear" }}
            >
              <motion.div
                className="absolute"
                style={{
                  left: `calc(50% + ${offsetX}px)`,
                  top: `calc(50% + ${offsetY}px)`,
                  transform: "translate(-50%, -50%)",
                }}
                animate={{ rotate: -direction, scale: [1, 1.15, 1] }}
                transition={{
                  rotate: { duration: icon.duration, repeat: Infinity, ease: "linear" },
                  scale: { duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: idx * 0.3 },
                }}
              >
                <div
                  className="flex items-center justify-center rounded-full glass"
                  style={{
                    width: icon.size + 14,
                    height: icon.size + 14,
                    boxShadow: `0 0 10px ${icon.color}40, 0 0 20px ${icon.color}20`,
                    border: `1px solid ${icon.color}30`,
                  }}
                >
                  <div style={{ width: icon.size, height: icon.size, filter: `drop-shadow(0 0 4px ${icon.color})` }}>
                    {icon.svg}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })}

        <motion.div
          className="absolute rounded-full"
          style={{ width: 130, height: 130 }}
          animate={{
            boxShadow: [
              "0 0 40px rgba(247,37,133,0.4), 0 0 80px rgba(124,58,237,0.3), inset 0 0 30px rgba(247,37,133,0.1)",
              "0 0 60px rgba(124,58,237,0.5), 0 0 100px rgba(6,214,160,0.3), inset 0 0 40px rgba(124,58,237,0.15)",
              "0 0 50px rgba(6,214,160,0.4), 0 0 90px rgba(247,37,133,0.25), inset 0 0 35px rgba(6,214,160,0.1)",
              "0 0 40px rgba(247,37,133,0.4), 0 0 80px rgba(124,58,237,0.3), inset 0 0 30px rgba(247,37,133,0.1)",
            ],
          }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />

        <motion.div
          className="relative z-10"
          style={{
            x: jitterX,
            y: jitterY,
            rotate: jitterRotate,
            scale: jitterScale,
          }}
        >
          <motion.svg
            width="130"
            height="130"
            viewBox="0 0 130 130"
            animate={isHovered ? { filter: "hue-rotate(60deg) brightness(1.2)" } : { filter: "hue-rotate(0deg) brightness(1)" }}
            transition={{ duration: 0.3 }}
          >
            <defs>
              <linearGradient id="jitterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f72585" />
                <stop offset="40%" stopColor="#7c3aed" />
                <stop offset="100%" stopColor="#06d6a0" />
              </linearGradient>
              <linearGradient id="jitterGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fb8500" />
                <stop offset="50%" stopColor="#7c3aed" />
                <stop offset="100%" stopColor="#06d6a0" />
              </linearGradient>
              <radialGradient id="jitterGlow" cx="50%" cy="40%" r="60%">
                <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#030014" stopOpacity="0" />
              </radialGradient>
              <filter id="jitterGlitch">
                <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="4" result="noise" seed="2" />
                <feDisplacementMap in="SourceGraphic" in2="noise" scale={isHovered ? 10 : 2} />
              </filter>
              <clipPath id="avatarClip">
                <circle cx="65" cy="65" r="55" />
              </clipPath>
            </defs>

            <motion.circle
              cx="65" cy="65" r="62"
              fill="none"
              stroke="url(#jitterGrad)"
              strokeWidth="1.5"
              strokeDasharray="6 8 2 8"
              opacity="0.6"
              animate={{ rotate: 360 }}
              transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
              style={{ transformOrigin: "65px 65px" }}
            />

            <motion.circle
              cx="65" cy="65" r="57"
              fill="none"
              stroke="url(#jitterGrad2)"
              strokeWidth="1"
              strokeDasharray="3 6"
              opacity="0.4"
              animate={{ rotate: -360 }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              style={{ transformOrigin: "65px 65px" }}
            />

            <circle cx="65" cy="65" r="52" fill="#0a0a2e" />
            <circle cx="65" cy="65" r="52" fill="url(#jitterGlow)" />

            <g filter="url(#jitterGlitch)" clipPath="url(#avatarClip)">
              <circle cx="65" cy="45" r="18" fill="url(#jitterGrad)" opacity="0.95" />
              <path
                d="M36 100 Q36 72 65 72 Q94 72 94 100"
                fill="url(#jitterGrad)"
                opacity="0.8"
              />
            </g>

            <motion.g
              animate={{ y: [0, -2, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            >
              <rect x="38" y="80" rx="6" ry="6" width="54" height="22" fill="#0a0a2e" opacity="0.85" />
              <rect x="38" y="80" rx="6" ry="6" width="54" height="22" fill="none" stroke="url(#jitterGrad)" strokeWidth="0.8" opacity="0.6" />
              <text
                x="65" y="95"
                fill="#eee8ff"
                fontSize="13"
                fontFamily="monospace"
                fontWeight="bold"
                textAnchor="middle"
                opacity="0.95"
              >
                &lt;/&gt;
              </text>
            </motion.g>

            <motion.circle
              cx="0" cy="0" r="4"
              fill="#f72585"
              style={{ filter: "drop-shadow(0 0 4px #f72585)" }}
              animate={{
                cx: [127, 65, 3, 65, 127],
                cy: [65, 3, 65, 127, 65],
              }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            />
            <motion.circle
              cx="0" cy="0" r="3"
              fill="#06d6a0"
              style={{ filter: "drop-shadow(0 0 4px #06d6a0)" }}
              animate={{
                cx: [3, 65, 127, 65, 3],
                cy: [65, 127, 65, 3, 65],
              }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            />
          </motion.svg>
        </motion.div>

        <motion.div
          className="absolute inset-0 rounded-full pointer-events-none z-20"
          style={{ background: "rgba(247,37,133,0.08)", mixBlendMode: "screen" }}
          animate={{ x: [-1.5, 1.5, -0.5, 1, -1, 0], opacity: [0.3, 0.6, 0.2, 0.5, 0.4, 0.3] }}
          transition={{ duration: 0.4, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute inset-0 rounded-full pointer-events-none z-20"
          style={{ background: "rgba(6,214,160,0.08)", mixBlendMode: "screen" }}
          animate={{ x: [1.5, -1.5, 0.5, -1, 1, 0], opacity: [0.2, 0.5, 0.4, 0.3, 0.6, 0.2] }}
          transition={{ duration: 0.35, repeat: Infinity, ease: "linear" }}
        />

        {isHovered && (
          <>
            <motion.div
              className="absolute inset-0 rounded-full pointer-events-none z-20"
              style={{ background: "rgba(247,37,133,0.2)", mixBlendMode: "screen" }}
              animate={{ x: [-3, 3, -2, 0], opacity: [0.5, 0.9, 0.3, 0.5] }}
              transition={{ duration: 0.15, repeat: Infinity }}
            />
            <motion.div
              className="absolute inset-0 rounded-full pointer-events-none z-20"
              style={{ background: "rgba(6,214,160,0.18)", mixBlendMode: "screen" }}
              animate={{ x: [3, -3, 2, 0], opacity: [0.3, 0.6, 0.9, 0.3] }}
              transition={{ duration: 0.12, repeat: Infinity }}
            />
            <motion.div
              className="absolute inset-0 rounded-full pointer-events-none z-20"
              style={{ background: "rgba(124,58,237,0.15)", mixBlendMode: "screen" }}
              animate={{ y: [-2, 2, -1, 0], opacity: [0.4, 0.7, 0.3, 0.4] }}
              transition={{ duration: 0.18, repeat: Infinity }}
            />
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

export function Hero() {
  const containerRef = useRef<HTMLElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 50, damping: 30 });
  const springY = useSpring(mouseY, { stiffness: 50, damping: 30 });
  const spotlightX = useTransform(springX, (v) => `${v}px`);
  const spotlightY = useTransform(springY, (v) => `${v}px`);
  const [shapes, setShapes] = useState<FloatingShape[]>([]);

  useEffect(() => {
    setShapes(generateShapes());
  }, []);

  useEffect(() => {
    const handleMouse = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener("mousemove", handleMouse);
    return () => window.removeEventListener("mousemove", handleMouse);
  }, [mouseX, mouseY]);

  const name = siteData.name;

  return (
    <section ref={containerRef} className="relative min-h-screen flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 bg-[#030014]">
        {orbs.map((orb, i) => (
          <div
            key={i}
            className="aurora-blob"
            style={{
              width: orb.size,
              height: orb.size,
              left: orb.x,
              top: orb.y,
              background: `radial-gradient(circle, ${orb.color}40, ${orb.color}00)`,
              animationDelay: `${orb.delay}s`,
            }}
          />
        ))}
      </div>

      <motion.div
        className="pointer-events-none absolute inset-0 z-10 opacity-30"
        style={{
          background: useTransform(
            [spotlightX, spotlightY],
            ([x, y]) =>
              `radial-gradient(600px circle at ${x} ${y}, rgba(124,58,237,0.15), transparent 60%)`
          ),
        }}
      />

      <div className="absolute inset-0 grid-bg opacity-40" />

      <div className="absolute inset-0">
        {shapes.map((s) => (
          <motion.div
            key={s.id}
            className="absolute rounded-full"
            style={{
              width: s.size,
              height: s.size,
              left: `${s.x}%`,
              top: `${s.y}%`,
              background: `radial-gradient(circle, rgba(124,58,237,0.6), rgba(247,37,133,0.3))`,
            }}
            animate={{
              y: [0, -40, 0],
              x: [0, 20, -20, 0],
              opacity: [0.3, 0.8, 0.3],
              scale: [1, 1.3, 1],
            }}
            transition={{
              duration: s.duration,
              delay: s.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#030014]" />

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] sm:w-[600px] sm:h-[600px] md:w-[800px] md:h-[800px] opacity-10">
        <motion.div
          className="w-full h-full rounded-full border border-accent/20"
          animate={{ rotate: 360 }}
          transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute inset-12 rounded-full border border-accent-pink/20"
          animate={{ rotate: -360 }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute inset-24 rounded-full border border-accent-cyan/20"
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        />
      </div>

      <SparkleEffect density={8} className="z-15" />

      <FloatingCodeSnippet />

      <div       className="relative z-20 mx-auto max-w-6xl px-4 sm:px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mb-8 inline-flex items-center gap-3 rounded-full glass px-5 py-2.5 glow-box"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-accent-green opacity-75 animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent-green" />
          </span>
          <span className="text-sm font-mono text-accent-light tracking-wide">
            Available for consulting
          </span>
        </motion.div>

        <JitterAvatar />

        <div className="overflow-hidden mb-4" style={{ perspective: "1000px" }}>
          <div className="flex justify-center flex-wrap">
            {name.split("").map((letter, i) => (
              <JitterLetter key={i} letter={letter} index={i} />
            ))}
          </div>
        </div>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.5 }}
          className="mt-4 sm:mt-6 text-base sm:text-lg md:text-xl lg:text-2xl shimmer-text max-w-3xl mx-auto font-light leading-relaxed"
        >
          {siteData.title}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.8 }}
          className="mt-8 sm:mt-12 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5"
        >
          <motion.a
            href="/contact"
            whileHover={{ scale: 1.05, boxShadow: "0 0 40px rgba(247,37,133,0.4), 0 0 80px rgba(124,58,237,0.3)" }}
            whileTap={{ scale: 0.95 }}
            className="group relative px-8 sm:px-10 py-3.5 sm:py-4 rounded-full font-semibold text-white overflow-hidden text-sm sm:text-base"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-accent-pink via-accent to-accent-cyan bg-[length:200%_100%] animate-[shimmer_3s_linear_infinite]" />
            <span className="relative z-10 flex items-center gap-2">
              Book a Call
              <motion.svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </motion.svg>
            </span>
          </motion.a>

          <motion.a
            href={siteData.cvLink}
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-8 sm:px-10 py-3.5 sm:py-4 rounded-full font-semibold glass glow-box hover:glow-box-strong transition-all duration-300 text-sm sm:text-base"
          >
            Download CV
          </motion.a>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 2.2 }}
          className="mt-10 sm:mt-16 flex flex-wrap items-center justify-center gap-2 sm:gap-3"
        >
          {siteData.skills.map((skill, i) => (
            <motion.span
              key={skill}
              initial={{ opacity: 0, scale: 0, rotate: -10 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{
                duration: 0.5,
                delay: 2.2 + i * 0.08,
                type: "spring",
                stiffness: 200,
              }}
              whileHover={{
                scale: 1.15,
                y: -4,
                boxShadow: "0 0 20px rgba(124,58,237,0.3)",
              }}
              className="px-3 sm:px-4 py-1 sm:py-1.5 text-[10px] sm:text-xs font-mono text-accent-light/80 glass rounded-full cursor-default"
            >
              {skill}
            </motion.span>
          ))}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 3, duration: 1 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20"
      >
        <motion.div
          animate={{ y: [0, 14, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="w-7 h-12 rounded-full border-2 border-accent/30 flex items-start justify-center p-2"
        >
          <motion.div
            animate={{ opacity: [0.5, 1, 0.5], height: [6, 12, 6] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-1 rounded-full bg-gradient-to-b from-accent-pink to-accent-cyan"
          />
        </motion.div>
      </motion.div>
    </section>
  );
}
