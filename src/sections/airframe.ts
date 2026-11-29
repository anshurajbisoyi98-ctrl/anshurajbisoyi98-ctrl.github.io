import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { glJet, jetPose } from '../engine/gl';

export function airframe(motion: boolean) {
  const section = document.getElementById('airframe')!;
  const jet = section.querySelector<HTMLElement>('.jet')!;
  const frame = section.querySelector<HTMLElement>('.jet-frame')!;
  glJet(section, frame);
  if (!motion) { jetPose.yaw = 315; jetPose.pitch = 6; return; }

  // Turn in on approach, then hold the frame centred for a full turn of the airframe.
  gsap.timeline({ scrollTrigger: { trigger: jet, start: 'top bottom', end: 'center center', scrub: true } })
    .fromTo(jetPose, { yaw: 200, pitch: 14 }, { yaw: 250, pitch: 8, ease: 'none' });
  gsap.timeline({ scrollTrigger: { trigger: jet, start: 'center center', end: '+=100%', pin: true, scrub: true } })
    .fromTo(jetPose, { yaw: 250, pitch: 8 }, { yaw: 400, pitch: 2, ease: 'none' });
  ScrollTrigger.refresh();
}
