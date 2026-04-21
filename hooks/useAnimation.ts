
import { useState, useEffect, useRef } from 'react';
import { AnimationFrame } from '../types';

export const useAnimation = (frames: AnimationFrame[]) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [fps, setFps] = useState(8);
  const [frameIndex, setFrameIndex] = useState(0);
  const timerRef = useRef<number | null>(null);

  // Validate frameIndex against current frames length
  const safeFrameIndex = frames.length > 0 && frameIndex >= frames.length ? 0 : frameIndex;
  const currentFrame = frames[safeFrameIndex];

  useEffect(() => {
    if (frames.length === 0) {
      setIsPlaying(false);
      return;
    }

    if (isPlaying) {
      timerRef.current = window.setInterval(() => {
        setFrameIndex((prev) => {
          const next = prev + 1;
          return next >= frames.length ? 0 : next;
        });
      }, 1000 / fps);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, fps, frames.length]);

  // Reset index if frames change significantly (e.g. new sequence loaded)
  useEffect(() => {
    if (frames.length > 0 && frameIndex >= frames.length) {
      setFrameIndex(0);
    }
  }, [frames.length]); // Removed frameIndex dependency to avoid loops

  const nextFrame = () => {
    setIsPlaying(false);
    setFrameIndex((safeFrameIndex + 1) % frames.length);
  };

  const setIndex = (i: number) => {
      setIsPlaying(false);
      setFrameIndex(i);
  }

  return {
    isPlaying,
    setIsPlaying,
    fps,
    setFps,
    frameIndex: safeFrameIndex,
    setFrameIndex: setIndex,
    currentFrame,
    nextFrame
  };
};
