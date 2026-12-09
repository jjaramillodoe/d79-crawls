import { Button } from '@once-ui-system/core';
import { StatusPage } from '@/components/StatusPage';

export default function NotFound() {
  return (
    <StatusPage
      icon="search"
      title="Page not found"
      description="The page you're looking for doesn't exist or has moved."
      action={
        <Button href="/" prefixIcon="home">
          Return home
        </Button>
      }
      secondaryAction={
        <Button href="/allprograms" variant="secondary">
          Browse all programs
        </Button>
      }
    />
  );
}
