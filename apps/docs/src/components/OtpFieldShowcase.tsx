import type { FC } from 'react';
import { OtpField } from '@ontoui/react';
import { Demo } from './Demo';

export const GeneralDemo: FC = () => (
  <Demo>
    <OtpField.Root length={6}>
      <OtpField.Input />
      <OtpField.Input />
      <OtpField.Input />
      <OtpField.Input />
      <OtpField.Input />
      <OtpField.Input />
    </OtpField.Root>
  </Demo>
);

export const GroupedDemo: FC = () => (
  <Demo>
    <OtpField.Root length={6}>
      <OtpField.Input />
      <OtpField.Input />
      <OtpField.Input />
      <OtpField.Separator />
      <OtpField.Input />
      <OtpField.Input />
      <OtpField.Input />
    </OtpField.Root>
  </Demo>
);

export const DisabledDemo: FC = () => (
  <Demo>
    <OtpField.Root length={6} disabled>
      <OtpField.Input />
      <OtpField.Input />
      <OtpField.Input />
      <OtpField.Input />
      <OtpField.Input />
      <OtpField.Input />
    </OtpField.Root>
  </Demo>
);
