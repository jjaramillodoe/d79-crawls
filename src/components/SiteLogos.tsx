import Link from 'next/link';
import { Media, Row } from '@once-ui-system/core';

function Logo({ src, alt }: { src: string; alt: string }) {
  return (
    <Media
      src={src}
      alt={alt}
      width="6rem"
      aspectRatio="1/1"
      objectFit="contain"
      sizes="96px"
      priority
      s={{ width: '4rem' }}
    />
  );
}

/** The D79 and NYC Public Schools logos across the top of a public page. */
export default function SiteLogos({ linkHome = false }: { linkHome?: boolean }) {
  const d79 = <Logo src="/img/d79-logo.png" alt="D79 Logo" />;

  return (
    <Row maxWidth="56rem" horizontal="between" vertical="center">
      {linkHome ? (
        <Link href="/" aria-label="District 79 home">
          {d79}
        </Link>
      ) : (
        d79
      )}
      <Logo src="/img/nycpublicshools-removebg-preview.png" alt="NYC Public Schools Logo" />
    </Row>
  );
}
