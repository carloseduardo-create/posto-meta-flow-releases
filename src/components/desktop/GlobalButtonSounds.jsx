import { useEffect } from 'react';

export default function GlobalButtonSounds() {
  useEffect(() => {
    let audioContext = null;
    let lastHoverAt = 0;

    const playTone = (frequency, endFrequency, duration, volume, waveform = 'sine') => {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!audioContext) audioContext = new AudioContextClass();
        if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        const now = audioContext.currentTime;
        oscillator.type = waveform;
        oscillator.frequency.setValueAtTime(frequency, now);
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start(now);
        oscillator.stop(now + duration + 0.01);
        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
        };
      } catch (error) {
        // Os efeitos sonoros nunca devem impedir o uso dos controles.
      }
    };

    const isButton = (target) => target instanceof Element
      ? target.closest('button, [role="button"], input[type="button"], input[type="submit"], input[type="reset"]')
      : null;

    const handlePointerOver = (event) => {
      const button = isButton(event.target);
      if (!button || (event.relatedTarget instanceof Node && button.contains(event.relatedTarget))) return;
      const now = Date.now();
      if (now - lastHoverAt < 65) return;
      lastHoverAt = now;
      playTone(720, 940, 0.055, 0.022, 'sine');
    };

    const handleClick = (event) => {
      if (!isButton(event.target)) return;
      playTone(520, 260, 0.085, 0.045, 'triangle');
    };

    document.addEventListener('pointerover', handlePointerOver, true);
    document.addEventListener('click', handleClick, true);

    return () => {
      document.removeEventListener('pointerover', handlePointerOver, true);
      document.removeEventListener('click', handleClick, true);
      if (audioContext && audioContext.state !== 'closed') audioContext.close().catch(() => {});
    };
  }, []);

  return null;
}
