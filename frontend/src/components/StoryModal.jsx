import React, { useCallback, useEffect, useRef, useState } from "react";
import { imageUrl } from "../data.js";
import MaterialIcon from "./MaterialIcon.jsx";

export default function StoryModal({ stories, storyIndex, setStoryIndex, close, openShop }) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const progressRef = useRef(0);
  const story = stories[storyIndex];
  const currentSlide = story?.slides?.[slideIndex];

  const goNext = useCallback(() => {
    progressRef.current = 0; setProgress(0);
    if (slideIndex < story.slides.length - 1) setSlideIndex((current) => current + 1);
    else if (storyIndex < stories.length - 1) { setStoryIndex((current) => current + 1); setSlideIndex(0); }
    else close();
  }, [close, setStoryIndex, slideIndex, story, stories.length, storyIndex]);

  const goPrevious = useCallback(() => {
    progressRef.current = 0; setProgress(0);
    if (slideIndex > 0) setSlideIndex((current) => current - 1);
    else if (storyIndex > 0) { const previous = storyIndex - 1; setStoryIndex(previous); setSlideIndex(stories[previous].slides.length - 1); }
  }, [setStoryIndex, slideIndex, storyIndex, stories]);

  useEffect(() => {
    if (paused || !currentSlide) return undefined;
    const startedAt = Date.now() - progressRef.current;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt; progressRef.current = elapsed; setProgress(elapsed);
      if (elapsed >= 5000) { window.clearInterval(timer); goNext(); }
    }, 40);
    return () => window.clearInterval(timer);
  }, [goNext, paused, currentSlide]);

  useEffect(() => {
    const handleKey = (event) => { if (event.key === "Escape") close(); if (event.key === "ArrowLeft") goNext(); if (event.key === "ArrowRight") goPrevious(); };
    window.addEventListener("keydown", handleKey); return () => window.removeEventListener("keydown", handleKey);
  }, [close, goNext, goPrevious]);

  if (!story || !currentSlide) return null;
  return <div className="story-overlay" onClick={close}><section className="story-viewer" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)}><img className="story-image" src={imageUrl(currentSlide.image, 900)} alt={currentSlide.headline} /><div className="story-image-shade" /><div className="story-viewer-top"><div className="story-progress-list">{story.slides.map((slide, index) => <span className="story-progress-track" key={slide.image}><i style={{ width: `${index < slideIndex ? 100 : index === slideIndex ? Math.min(progress / 50, 100) : 0}%` }} /></span>)}</div><div className="story-account"><span className="story-avatar"><MaterialIcon name="photo_camera" size={16} /></span><b>هایپرتو</b><small>استوری تازه</small></div><div className="story-actions"><button aria-label={paused ? "ادامه استوری" : "توقف استوری"} onClick={() => setPaused((value) => !value)}><MaterialIcon name={paused ? "play_arrow" : "pause"} size={18} /></button><button aria-label="بستن استوری" onClick={close}><MaterialIcon name="close" size={20} /></button></div></div><button className="story-tap story-tap-previous" aria-label="استوری قبلی" onClick={goPrevious} /><button className="story-tap story-tap-next" aria-label="استوری بعدی" onClick={goNext} /><div className="story-caption"><small>{story.label}</small><h2>{currentSlide.headline}</h2><p>{currentSlide.caption}</p><button className="story-shop-button" onClick={openShop}>دیدن پیشنهادها <MaterialIcon name="arrow_back" size={16} /></button></div></section></div>;
}
