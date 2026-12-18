import { motion } from 'framer-motion';

function CrystalCluster({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 220 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Back violet crystal */}
      <polygon points="88,20 124,62 110,192 64,192 52,78" fill="#5e37c4" />
      <polygon points="88,20 124,62 110,192 88,192" fill="#8b5cf6" />
      <polygon points="88,20 104,68 88,192 64,192" fill="#a78bfa" opacity="0.55" />

      {/* Left cyan crystal */}
      <polygon points="36,78 68,108 62,196 18,196 14,118" fill="#0ea5e9" />
      <polygon points="36,78 68,108 62,196 36,196" fill="#38e4ff" />
      <polygon points="36,78 48,112 36,196 22,196" fill="#baf4ff" opacity="0.55" />

      {/* Right magenta crystal */}
      <polygon points="154,66 184,102 174,196 122,196 118,108" fill="#a21caf" />
      <polygon points="154,66 184,102 174,196 150,196" fill="#e879f9" />

      {/* Ground rock silhouette */}
      <path d="M0 198 L24 168 L74 176 L112 162 L166 174 L214 198 Z" fill="#12102f" />
    </svg>
  );
}

const FLOATING_MOTES = [
  { id: 1, x: '12%', y: '22%', size: 5, color: '#38e4ff', duration: 6.2, delay: 0 },
  { id: 2, x: '84%', y: '18%', size: 6, color: '#e879f9', duration: 7.4, delay: 1.1 },
  { id: 3, x: '24%', y: '76%', size: 4, color: '#a78bfa', duration: 5.8, delay: 0.6 },
  { id: 4, x: '78%', y: '72%', size: 5, color: '#38e4ff', duration: 6.8, delay: 1.8 },
  { id: 5, x: '91%', y: '44%', size: 4, color: '#ffbe3b', duration: 8.1, delay: 0.4 },
  { id: 6, x: '7%', y: '52%', size: 5, color: '#ff7597', duration: 7.0, delay: 2.2 },
];

export function BackgroundScene() {
  return (
    <div className="bg-scene" aria-hidden="true">
      <CrystalCluster className="bg-crystals-left" />
      <CrystalCluster className="bg-crystals-right" />
      <CrystalCluster className="bg-crystals-top" />

      {FLOATING_MOTES.map((mote) => (
        <motion.span
          key={mote.id}
          style={{
            position: 'absolute',
            left: mote.x,
            top: mote.y,
            width: mote.size,
            height: mote.size,
            borderRadius: '999px',
            backgroundColor: mote.color,
            boxShadow: `0 0 12px ${mote.color}`,
          }}
          animate={{
            y: [-10, 10, -10],
            opacity: [0.3, 0.85, 0.3],
            scale: [0.9, 1.25, 0.9],
          }}
          transition={{
            duration: mote.duration,
            delay: mote.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}
