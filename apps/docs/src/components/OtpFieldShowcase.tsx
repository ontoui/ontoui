import type { FC } from 'react';
import { OtpField } from '@ontoui/react';
import { Demo } from './Demo';

export const GeneralDemo: FC = () => (
  <Demo>
    <OtpField.Root length={6}>
      <OtpField.Input aria-label="Character 1 of 6" />
      <OtpField.Input aria-label="Character 2 of 6" />
      <OtpField.Input aria-label="Character 3 of 6" />
      <OtpField.Input aria-label="Character 4 of 6" />
      <OtpField.Input aria-label="Character 5 of 6" />
      <OtpField.Input aria-label="Character 6 of 6" />
    </OtpField.Root>
  </Demo>
);

export const GroupedDemo: FC = () => (
  <Demo>
    <OtpField.Root length={6}>
      <OtpField.Input aria-label="Character 1 of 6" />
      <OtpField.Input aria-label="Character 2 of 6" />
      <OtpField.Input aria-label="Character 3 of 6" />
      <OtpField.Separator />
      <OtpField.Input aria-label="Character 4 of 6" />
      <OtpField.Input aria-label="Character 5 of 6" />
      <OtpField.Input aria-label="Character 6 of 6" />
    </OtpField.Root>
  </Demo>
);

export const DisabledDemo: FC = () => (
  <Demo>
    <OtpField.Root length={6} disabled>
      <OtpField.Input aria-label="Character 1 of 6" />
      <OtpField.Input aria-label="Character 2 of 6" />
      <OtpField.Input aria-label="Character 3 of 6" />
      <OtpField.Input aria-label="Character 4 of 6" />
      <OtpField.Input aria-label="Character 5 of 6" />
      <OtpField.Input aria-label="Character 6 of 6" />
    </OtpField.Root>
  </Demo>
);
