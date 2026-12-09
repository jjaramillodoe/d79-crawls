import Image from 'next/image';
import { Column } from '@once-ui-system/core';

type Opacity = 10 | 20 | 30;

/**
 * The faint D79 asterisk pattern behind a page. Place it as the first child of
 * a positioned container (Row/Column are position: relative by default); the
 * content that follows it paints above it.
 */
export default function BackgroundPattern({ opacity = 10 }: { opacity?: Opacity }) {
  return (
    <Column position="absolute" top="0" left="0" fill opacity={opacity} pointerEvents="none">
      <Image src="/img/asterisk.png" alt="" fill priority style={{ objectFit: 'cover' }} />
    </Column>
  );
}
