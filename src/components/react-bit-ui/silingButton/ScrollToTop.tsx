'use client';

import { useEffect, useState } from 'react';

import SlingButton from "../silingButton/SlingButton";

export default function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const updateVisibility = () => setVisible(window.scrollY > 300);

    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    return () => window.removeEventListener('scroll', updateVisibility);
  }, []);

  return (
    <span className="scroll-to-top" data-visible={visible ? '' : undefined} aria-hidden={!visible}>
      <SlingButton
        size={40}
        ariaLabel="Scroll to top"
        interactionHint="Activate to smoothly scroll to the top, or drag away and release."
        padColor="var(--scroll-to-top-pad)"
        iconColor="var(--scroll-to-top-icon)"
        accentColor="#00C78A"
        wellColor="var(--scroll-to-top-well)"
        bandColor="var(--scroll-to-top-band)"
        onSend={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      />
    </span>
  );
}
