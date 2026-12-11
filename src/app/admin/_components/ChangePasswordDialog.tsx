'use client';

import { useState, type FormEvent } from 'react';
import { Button, Column, Dialog, Feedback, Input, Row, useToast } from '@once-ui-system/core';
import { MIN_PASSWORD_LENGTH, passwordProblem } from '@/lib/password';

const FORM_ID = 'change-password-form';

type Field = 'currentPassword' | 'newPassword' | 'confirmPassword';

/** The signed-in admin's own password: current, new, and the new one again. */
export function ChangePasswordDialog({ open, email, onClose }: { open: boolean; email: string; onClose: () => void }) {
  const { addToast } = useToast();
  const [values, setValues] = useState<Record<Field, string>>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const close = () => {
    if (saving) return;
    setValues({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setErrors({});
    setFormError(null);
    onClose();
  };

  const set = (field: Field) => (value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found: Partial<Record<Field, string>> = {};
    if (!values.currentPassword) found.currentPassword = 'Enter your current password.';
    const problem = passwordProblem(values.newPassword);
    if (problem) found.newPassword = problem;
    else if (values.newPassword === values.currentPassword) {
      found.newPassword = 'Choose a password different from your current one.';
    }
    if (!found.newPassword && values.confirmPassword !== values.newPassword) {
      found.confirmPassword = "The passwords don't match.";
    }
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const response = await fetch('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: values.currentPassword, newPassword: values.newPassword }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = data.message || "Couldn't change your password. Try again.";
        if (data.field === 'currentPassword' || data.field === 'newPassword') {
          setErrors({ [data.field as Field]: message });
        } else {
          setFormError(message);
        }
        return;
      }
      setSaving(false);
      addToast({ tone: 'success', message: 'Password changed. Use the new one next time you log in.' });
      setValues({ currentPassword: '', newPassword: '', confirmPassword: '' });
      onClose();
    } catch {
      setFormError('Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Change password"
      description="You'll stay logged in on this device."
      footer={
        <Row fillWidth horizontal="end" gap="8">
          <Button variant="secondary" disabled={saving} onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form={FORM_ID} prefixIcon="key" loading={saving}>
            Change password
          </Button>
        </Row>
      }
    >
      <form id={FORM_ID} onSubmit={submit} noValidate>
        <Column gap="16">
          {formError && <Feedback tone="danger" description={formError} />}
          {/* Lets password managers file the new password under the right account. */}
          <input type="text" name="username" autoComplete="username" value={email} hidden readOnly />
          <Input
            id="current-password"
            type="password"
            label="Current password"
            autoComplete="current-password"
            value={values.currentPassword}
            onChange={(e) => set('currentPassword')(e.target.value)}
            errorMessage={errors.currentPassword}
          />
          <Input
            id="new-password"
            type="password"
            label="New password"
            description={`At least ${MIN_PASSWORD_LENGTH} characters.`}
            autoComplete="new-password"
            value={values.newPassword}
            onChange={(e) => set('newPassword')(e.target.value)}
            errorMessage={errors.newPassword}
          />
          <Input
            id="confirm-password"
            type="password"
            label="Confirm new password"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={(e) => set('confirmPassword')(e.target.value)}
            errorMessage={errors.confirmPassword}
          />
        </Column>
      </form>
    </Dialog>
  );
}
