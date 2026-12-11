'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import {
  Column,
  Grid,
  Heading,
  Icon,
  type IconName,
  Row,
  SmartLink,
  Text,
} from '@once-ui-system/core';

const QUICK_LINKS = [
  { href: 'https://www.schools.nyc.gov/learning/adult-education', label: 'Adult Education' },
  { href: 'https://www.schools.nyc.gov', label: 'NYC Public Schools' },
];

const CONTACTS = [
  { name: 'Javier Jaramillo', email: 'jjaramillo7@schools.nyc.gov' },
  { name: 'Stacey Oliger', email: 'SOliger@schools.nyc.gov' },
];

function FooterHeading({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <Row gap="8" vertical="center">
      <Icon name={icon} size="s" onBackground="brand-medium" />
      <Heading as="h3" textVariant="heading-strong-s" onBackground="brand-strong">
        {children}
      </Heading>
    </Row>
  );
}

export default function Footer() {
  // The admin pages (except the narrow login form) use the wider xl layout;
  // keep the footer lined up with them.
  const path = usePathname() ?? '';
  const wide = path.startsWith('/admin') && path !== '/admin/login';
  return (
    <Column
      as="footer"
      fillWidth
      horizontal="center"
      marginTop="auto"
      background="surface"
      borderTop="brand-alpha-medium"
      paddingX="16"
      paddingY="48"
    >
      <Column maxWidth={wide ? 'xl' : 'l'} gap="32">
        <Grid columns="3" s={{ columns: "1" }} gap="32">
          {/* About */}
          <Column gap="12">
            <FooterHeading icon="people">District 79</FooterHeading>
            <Text textVariant="body-default-s" onBackground="neutral-weak">
              Empowering adult learners through quality education and professional development
              opportunities.
            </Text>
            <Text textVariant="body-default-s" onBackground="neutral-weak">
              © {new Date().getFullYear()} District 79. All rights reserved.
            </Text>
          </Column>

          {/* Quick links */}
          <Column gap="12">
            <FooterHeading icon="globe">Quick Links</FooterHeading>
            <Column as="ul" gap="12" margin="0" padding="0">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <SmartLink
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    suffixIcon="externalLink"
                  >
                    {link.label}
                  </SmartLink>
                </li>
              ))}
            </Column>
          </Column>

          {/* Contact */}
          <Column gap="12">
            <FooterHeading icon="mail">Contact Us</FooterHeading>
            <Column gap="4">
              <Text textVariant="label-strong-s">Need Help?</Text>
              <Text textVariant="body-default-s" onBackground="neutral-weak">
                Contact our team for assistance
              </Text>
            </Column>
            {CONTACTS.map((contact) => (
              <Column key={contact.email} gap="2">
                <Text textVariant="label-default-s">{contact.name}</Text>
                <SmartLink href={`mailto:${contact.email}`} prefixIcon="mail">
                  {contact.email}
                </SmartLink>
              </Column>
            ))}
          </Column>
        </Grid>

        {/* Bottom bar */}
        <Row
          borderTop
          paddingTop="24"
          gap="16"
          horizontal="between"
          vertical="center"
          s={{ direction: "column" }}
          textVariant="body-default-s"
          onBackground="neutral-weak"
        >
          <Text>Having technical issues? Reach out to our support team above.</Text>
          <Text>Built with ❤️ for District 79</Text>
        </Row>
      </Column>
    </Column>
  );
}
