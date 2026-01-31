'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface GhostTextConfig {
  text: string;
  top: string;
  left: string;
  rotation: number;
  delay: number;
  size: string;
}

interface GhostWritingProps {
  variant?: 'full' | 'minimal' | 'subtle';
}

// Ghost writing on the wall effect - positioned above content
export function GhostWriting({ variant = 'full' }: GhostWritingProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  // Different configurations based on variant
  const getGhostTexts = (): GhostTextConfig[] => {
    if (variant === 'minimal') {
      return [
        // Top corners
        { 
          text: "Private by design.", 
          top: "8%", 
          left: "5%", 
          rotation: -6, 
          delay: 0,
          size: "1.2rem"
        },
        { 
          text: "Invisible by default.", 
          top: "12%", 
          left: "80%", 
          rotation: 8, 
          delay: 2,
          size: "1rem"
        },
        // Bottom corners
        { 
          text: "Specter is your secret friend.", 
          top: "85%", 
          left: "3%", 
          rotation: 5, 
          delay: 3.5,
          size: "1.1rem"
        },
        { 
          text: "Use wisely.", 
          top: "88%", 
          left: "85%", 
          rotation: -7, 
          delay: 1.5,
          size: "1.2rem"
        },
      ];
    }

    if (variant === 'subtle') {
      return [
        { 
          text: "Invisible by default.", 
          top: "5%", 
          left: "70%", 
          rotation: 5, 
          delay: 1,
          size: "1rem"
        },
      ];
    }

    // Full variant - all 4 phrases
    return [
      { 
        text: "Private by design.", 
        top: "15%", 
        left: "8%", 
        rotation: -8, 
        delay: 0,
        size: "1.4rem"
      },
      { 
        text: "Invisible by default.", 
        top: "22%", 
        left: "30%", 
        rotation: 5, 
        delay: 2.5,
        size: "1.2rem"
      },
      { 
        text: "Specter is your secret friend.", 
        top: "12%", 
        left: "55%", 
        rotation: -4, 
        delay: 1.2,
        size: "1.3rem"
      },
      { 
        text: "Use wisely.", 
        top: "20%", 
        left: "82%", 
        rotation: 10, 
        delay: 3.5,
        size: "1.1rem"
      },
    ];
  };

  const ghostTexts = getGhostTexts();

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none select-none z-0">
      {ghostTexts.map((ghost, i) => (
        <motion.div
          key={i}
          className="absolute whitespace-nowrap font-handwriting"
          style={{
            top: ghost.top,
            left: ghost.left,
            rotate: ghost.rotation,
            fontSize: ghost.size,
          }}
          initial={{ opacity: 0 }}
          animate={{ 
            opacity: [0, 0.25, 0.08, 0.35, 0.12, 0.28, 0.05, 0.2, 0.1, 0],
          }}
          transition={{
            duration: 10,
            delay: ghost.delay + 0.5,
            repeat: Infinity,
            repeatDelay: 3,
            ease: 'easeInOut',
          }}
        >
          <motion.span
            animate={{
              x: [0, 3, -2, 2, 0],
              y: [0, -2, 1, -1, 0],
            }}
            transition={{
              duration: 8,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="inline-block text-ink/40"
            style={{
              textShadow: '0 0 30px rgba(255,255,255,0.4), 0 0 60px rgba(255,255,255,0.15)',
            }}
          >
            {ghost.text}
          </motion.span>
        </motion.div>
      ))}
    </div>
  );
}

export default GhostWriting;
