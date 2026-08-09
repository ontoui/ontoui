import { useState, useCallback } from 'react';
import type { FC } from 'react';
import {
  Button,
  DataGrid,
  Radio,
  RadioGroup,
  Select,
  Slider,
  Switch,
  Tabs,
  TextField,
} from '@ontoui/react';

// ─── Scenario 1: User Management ───────────────────────────────────────────

interface User {
  id: number;
  name: string;
  role: string;
  status: string;
}

const users: User[] = [
  { id: 1, name: 'Alice Martin', role: 'Engineer', status: 'Active' },
  { id: 2, name: 'Bob Chen', role: 'Designer', status: 'Active' },
  { id: 3, name: 'Carol Kim', role: 'Manager', status: 'Inactive' },
  { id: 4, name: 'David Lee', role: 'Engineer', status: 'Active' },
  { id: 5, name: 'Eva Novak', role: 'Analyst', status: 'Pending' },
];

const userColumns = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'role', header: 'Role' },
  { accessorKey: 'status', header: 'Status' },
];

const UserManagement: FC = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%' }}>
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        gap: 10,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ flex: '0 0 160px' }}>
        <Select.Root>
          <Select.Label>Role</Select.Label>
          <Select.Trigger placeholder="All roles" />
          <Select.Popup>
            <Select.Item value="all">All roles</Select.Item>
            <Select.Item value="engineer">Engineer</Select.Item>
            <Select.Item value="designer">Designer</Select.Item>
            <Select.Item value="manager">Manager</Select.Item>
            <Select.Item value="analyst">Analyst</Select.Item>
          </Select.Popup>
        </Select.Root>
      </div>
      <div style={{ flex: '0 0 160px' }}>
        <Select.Root>
          <Select.Label>Status</Select.Label>
          <Select.Trigger placeholder="All statuses" />
          <Select.Popup>
            <Select.Item value="all">All</Select.Item>
            <Select.Item value="active">Active</Select.Item>
            <Select.Item value="inactive">Inactive</Select.Item>
            <Select.Item value="pending">Pending</Select.Item>
          </Select.Popup>
        </Select.Root>
      </div>
      <div style={{ marginLeft: 'auto' }}>
        <Button.Root>
          <Button.Text>Add User</Button.Text>
        </Button.Root>
      </div>
    </div>
    <DataGrid data={users} columns={userColumns} striped style={{ width: '100%' }} />
  </div>
);

// ─── Scenario 2: Account Settings ──────────────────────────────────────────

const SectionDivider: FC<{ children: string }> = ({ children }) => (
  <div
    style={{
      fontSize: '0.6875rem',
      fontWeight: 600,
      color: 'var(--text-muted)',
      textTransform: 'uppercase',
      letterSpacing: '0.07em',
      paddingBottom: 8,
      borderBottom: '1px solid var(--bg-card-border)',
      marginBottom: 4,
    }}
  >
    {children}
  </div>
);

const AccountSettings: FC = () => (
  <div style={{ width: '100%' }}>
    <Tabs.Root defaultValue="profile">
      <Tabs.List>
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="notifications">Notifications</Tabs.Tab>
        <Tabs.Tab value="security">Security</Tabs.Tab>
        <Tabs.Tab value="appearance">Appearance</Tabs.Tab>
      </Tabs.List>

      {/* ── Profile ── */}
      <Tabs.Panel value="profile">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 16 }}>
          {/* Avatar row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                background: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1rem',
                fontWeight: 700,
                color: '#fff',
                flexShrink: 0,
              }}
            >
              AM
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text)' }}>
                Alice Martin
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <Button.Root variant="secondary">
                  <Button.Text>Change photo</Button.Text>
                </Button.Root>
                <Button.Root variant="secondary">
                  <Button.Text>Remove</Button.Text>
                </Button.Root>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <TextField.Root style={{ flex: 1 }}>
              <TextField.Label>First name</TextField.Label>
              <TextField.Control placeholder="Alice" />
            </TextField.Root>
            <TextField.Root style={{ flex: 1 }}>
              <TextField.Label>Last name</TextField.Label>
              <TextField.Control placeholder="Martin" />
            </TextField.Root>
          </div>
          <TextField.Root>
            <TextField.Label>Email</TextField.Label>
            <TextField.Control type="email" placeholder="alice@example.com" />
          </TextField.Root>
          <div style={{ display: 'flex', gap: 12 }}>
            <TextField.Root style={{ flex: 1 }}>
              <TextField.Label>Job title</TextField.Label>
              <TextField.Control placeholder="Software Engineer" />
            </TextField.Root>
            <div style={{ flex: 1 }}>
              <Select.Root defaultValue="utc-8">
                <Select.Label>Timezone</Select.Label>
                <Select.Trigger />
                <Select.Popup>
                  <Select.Item value="utc-8">UTC−8 Pacific</Select.Item>
                  <Select.Item value="utc-5">UTC−5 Eastern</Select.Item>
                  <Select.Item value="utc+0">UTC+0 London</Select.Item>
                  <Select.Item value="utc+1">UTC+1 Berlin</Select.Item>
                  <Select.Item value="utc+3">UTC+3 Moscow</Select.Item>
                </Select.Popup>
              </Select.Root>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, paddingTop: 2 }}>
            <Button.Root>
              <Button.Text>Save changes</Button.Text>
            </Button.Root>
            <Button.Root variant="secondary">
              <Button.Text>Cancel</Button.Text>
            </Button.Root>
          </div>
        </div>
      </Tabs.Panel>

      {/* ── Notifications ── */}
      <Tabs.Panel value="notifications">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, paddingTop: 16 }}>
          <SectionDivider>Alerts</SectionDivider>
          {[
            { label: 'Email alerts', desc: 'Receive updates via email', on: true },
            { label: 'Push notifications', desc: 'Browser push notifications', on: true },
            { label: 'SMS alerts', desc: 'Text for critical events only', on: false },
          ].map(({ label, desc, on }) => (
            <label
              key={label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '10px 0',
                borderBottom: '1px solid var(--bg-card-border)',
                cursor: 'pointer',
              }}
            >
              <div>
                <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text)' }}>
                  {label}
                </div>
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>{desc}</div>
              </div>
              <Switch.Root defaultChecked={on}>
                <Switch.Thumb />
              </Switch.Root>
            </label>
          ))}

          <div style={{ marginTop: 14 }}>
            <SectionDivider>Marketing</SectionDivider>
          </div>
          {[
            { label: 'Weekly digest', desc: 'Summary sent every Monday', on: false },
            { label: 'Product updates', desc: 'New features and releases', on: true },
            { label: 'Promotional emails', desc: 'Deals and special offers', on: false },
          ].map(({ label, desc, on }) => (
            <label
              key={label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '10px 0',
                borderBottom: '1px solid var(--bg-card-border)',
                cursor: 'pointer',
              }}
            >
              <div>
                <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text)' }}>
                  {label}
                </div>
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>{desc}</div>
              </div>
              <Switch.Root defaultChecked={on}>
                <Switch.Thumb />
              </Switch.Root>
            </label>
          ))}
        </div>
      </Tabs.Panel>

      {/* ── Security ── */}
      <Tabs.Panel value="security">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 16 }}>
          <SectionDivider>Change password</SectionDivider>
          <TextField.Root>
            <TextField.Label>Current password</TextField.Label>
            <TextField.Control type="password" placeholder="••••••••" />
          </TextField.Root>
          <div style={{ display: 'flex', gap: 12 }}>
            <TextField.Root style={{ flex: 1 }}>
              <TextField.Label>New password</TextField.Label>
              <TextField.Control type="password" placeholder="••••••••" />
            </TextField.Root>
            <TextField.Root style={{ flex: 1 }}>
              <TextField.Label>Confirm password</TextField.Label>
              <TextField.Control type="password" placeholder="••••••••" />
            </TextField.Root>
          </div>
          <Button.Root>
            <Button.Text>Update password</Button.Text>
          </Button.Root>

          <SectionDivider>Two-factor authentication</SectionDivider>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div>
              <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text)' }}>
                Enable 2FA
              </div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                Authenticator app or SMS
              </div>
            </div>
            <Switch.Root>
              <Switch.Thumb />
            </Switch.Root>
          </label>

          <SectionDivider>Session</SectionDivider>
          <Select.Root defaultValue="4h">
            <Select.Label>Auto sign-out after</Select.Label>
            <Select.Trigger />
            <Select.Popup>
              <Select.Item value="30m">30 minutes</Select.Item>
              <Select.Item value="1h">1 hour</Select.Item>
              <Select.Item value="4h">4 hours</Select.Item>
              <Select.Item value="1d">1 day</Select.Item>
              <Select.Item value="never">Never</Select.Item>
            </Select.Popup>
          </Select.Root>
        </div>
      </Tabs.Panel>

      {/* ── Appearance ── */}
      <Tabs.Panel value="appearance">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingTop: 16 }}>
          <div>
            <SectionDivider>Theme</SectionDivider>
            <div style={{ paddingTop: 8 }}>
              <RadioGroup defaultValue="system">
                {[
                  { value: 'system', label: 'System', desc: 'Follows your OS preference' },
                  { value: 'light', label: 'Light', desc: 'Always use light mode' },
                  { value: 'dark', label: 'Dark', desc: 'Always use dark mode' },
                ].map(({ value, label, desc }) => (
                  <label
                    key={value}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      cursor: 'pointer',
                      padding: '5px 0',
                    }}
                  >
                    <Radio value={value} />
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text)' }}>
                        {label}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{desc}</div>
                    </div>
                  </label>
                ))}
              </RadioGroup>
            </div>
          </div>

          <div>
            <SectionDivider>Interface</SectionDivider>
            <div style={{ paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <Select.Root defaultValue="default">
                <Select.Label>Density</Select.Label>
                <Select.Trigger />
                <Select.Popup>
                  <Select.Item value="compact">Compact</Select.Item>
                  <Select.Item value="default">Default</Select.Item>
                  <Select.Item value="comfortable">Comfortable</Select.Item>
                </Select.Popup>
              </Select.Root>
              <Slider.Root defaultValue={14} min={12} max={20}>
                <Slider.Label>Font size</Slider.Label>
                <Slider.Value />
                <Slider.Control>
                  <Slider.Track>
                    <Slider.Indicator />
                    <Slider.Thumb aria-label="Font size" />
                  </Slider.Track>
                </Slider.Control>
              </Slider.Root>
            </div>
          </div>

          <Button.Root>
            <Button.Text>Save preferences</Button.Text>
          </Button.Root>
        </div>
      </Tabs.Panel>
    </Tabs.Root>
  </div>
);

// ─── Scenario 3: Analytics Dashboard ──────────────────────────────────────

interface Transaction {
  order: string;
  customer: string;
  amount: string;
  status: string;
  date: string;
}

const transactions: Transaction[] = [
  { order: '#3842', customer: 'Alice Martin', amount: '$249.00', status: 'Paid', date: 'May 29' },
  { order: '#3841', customer: 'Bob Chen', amount: '$89.00', status: 'Pending', date: 'May 28' },
  { order: '#3840', customer: 'Carol Kim', amount: '$540.50', status: 'Paid', date: 'May 27' },
  { order: '#3839', customer: 'David Lee', amount: '$129.00', status: 'Failed', date: 'May 26' },
  { order: '#3838', customer: 'Eva Novak', amount: '$320.00', status: 'Paid', date: 'May 25' },
];

const txColumns = [
  { accessorKey: 'order', header: 'Order' },
  { accessorKey: 'customer', header: 'Customer' },
  { accessorKey: 'amount', header: 'Amount' },
  { accessorKey: 'status', header: 'Status' },
  { accessorKey: 'date', header: 'Date' },
];

const NAV_ITEMS = [
  { label: 'Dashboard', active: true },
  { label: 'Analytics', active: false },
  { label: 'Customers', active: false },
  { label: 'Orders', active: false },
  { label: 'Settings', active: false },
];

interface StatCardProps {
  label: string;
  value: string;
  delta: string;
  positive?: boolean;
}

const StatCard: FC<StatCardProps> = ({ label, value, delta, positive = true }) => (
  <div
    style={{
      flex: 1,
      background: 'var(--bg)',
      border: '1px solid var(--bg-card-border)',
      borderRadius: 10,
      padding: '14px 16px',
    }}
  >
    <div
      style={{
        fontSize: '0.7rem',
        color: 'var(--text-muted)',
        marginBottom: 6,
        textTransform: 'uppercase',
        letterSpacing: '0.06em',
        fontWeight: 600,
      }}
    >
      {label}
    </div>
    <div
      style={{
        fontSize: '1.5rem',
        fontWeight: 800,
        color: 'var(--text)',
        lineHeight: 1,
        marginBottom: 6,
      }}
    >
      {value}
    </div>
    <div style={{ fontSize: '0.75rem', color: positive ? '#3dbf7a' : '#e05252', fontWeight: 500 }}>
      {delta}
    </div>
  </div>
);

const Dashboard: FC = () => (
  <div style={{ display: 'flex', width: '100%', height: '100%', overflow: 'hidden' }}>
    {/* Sidebar */}
    <div
      style={{
        width: 164,
        flexShrink: 0,
        borderRight: '1px solid var(--bg-card-border)',
        padding: '12px 10px',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        background: 'var(--bg-card)',
      }}
    >
      <div
        style={{
          fontSize: '0.875rem',
          fontWeight: 700,
          color: 'var(--text)',
          padding: '2px 8px 12px',
          borderBottom: '1px solid var(--bg-card-border)',
          marginBottom: 6,
          letterSpacing: '-0.01em',
        }}
      >
        Acme Inc.
      </div>
      {NAV_ITEMS.map(({ label, active }) => (
        <div
          key={label}
          style={{
            padding: '7px 10px',
            borderRadius: 7,
            background: active ? 'rgba(107, 159, 255, 0.1)' : 'transparent',
            color: active ? 'var(--accent)' : 'var(--text-muted)',
            fontSize: '0.8125rem',
            fontWeight: active ? 600 : 400,
            cursor: 'pointer',
            transition: 'background 0.15s',
          }}
        >
          {label}
        </div>
      ))}
    </div>

    {/* Main content */}
    <div
      style={{
        flex: 1,
        minWidth: 0,
        overflow: 'auto',
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      {/* Page header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div>
          <div
            style={{
              fontSize: '0.7rem',
              color: 'var(--text-muted)',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: 2,
            }}
          >
            Overview
          </div>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text)' }}>Dashboard</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <div style={{ width: 138 }}>
            <Select.Root defaultValue="30d">
              <Select.Trigger />
              <Select.Popup>
                <Select.Item value="7d">Last 7 days</Select.Item>
                <Select.Item value="30d">Last 30 days</Select.Item>
                <Select.Item value="90d">Last 90 days</Select.Item>
                <Select.Item value="1y">This year</Select.Item>
              </Select.Popup>
            </Select.Root>
          </div>
          <Button.Root variant="secondary">
            <Button.Text>Export</Button.Text>
          </Button.Root>
          <Button.Root>
            <Button.Text>New Order</Button.Text>
          </Button.Root>
        </div>
      </div>

      {/* KPI cards */}
      <div style={{ display: 'flex', gap: 10 }}>
        <StatCard label="Revenue" value="$48,295" delta="↑ 12% vs last month" />
        <StatCard label="Orders" value="1,284" delta="↑ 8% vs last month" />
        <StatCard label="Active Users" value="9,741" delta="↓ 2% vs last month" positive={false} />
      </div>

      {/* Transactions */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
          }}
        >
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text)' }}>
            Recent Transactions
          </div>
          <Button.Root variant="secondary">
            <Button.Text>View all</Button.Text>
          </Button.Root>
        </div>
        <DataGrid data={transactions} columns={txColumns} striped style={{ width: '100%' }} />
      </div>
    </div>
  </div>
);

// ─── Scenario 6: Login Form ────────────────────────────────────────────────

const LoginForm: FC = () => (
  <div
    style={{
      display: 'flex',
      width: '100%',
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg)',
      padding: '24px',
    }}
  >
    {/* Floating card */}
    <div
      style={{
        width: '100%',
        maxWidth: 360,
        background: 'var(--bg-card)',
        border: '1px solid var(--bg-card-border)',
        borderRadius: 14,
        padding: '32px 28px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
      }}
    >
      {/* Brand */}
      <div
        style={{
          fontSize: '0.9375rem',
          fontWeight: 700,
          color: 'var(--text)',
          letterSpacing: '-0.02em',
          marginBottom: 22,
          textAlign: 'center',
        }}
      >
        ◆ Acme
      </div>

      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div
          style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text)', marginBottom: 5 }}
        >
          Welcome back
        </div>
        <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
          Enter your credentials to sign in
        </div>
      </div>

      {/* Social buttons */}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 18 }}>
        <Button.Root variant="secondary">
          <Button.Text>GitHub</Button.Text>
        </Button.Root>
        <Button.Root variant="secondary">
          <Button.Text>Google</Button.Text>
        </Button.Root>
        <Button.Root variant="secondary">
          <Button.Text>Microsoft</Button.Text>
        </Button.Root>
      </div>

      {/* Divider */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
        <div style={{ flex: 1, height: 1, background: 'var(--bg-card-border)' }} />
        <span
          style={{
            fontSize: '0.6875rem',
            color: 'var(--text-muted)',
            flexShrink: 0,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
          }}
        >
          or
        </span>
        <div style={{ flex: 1, height: 1, background: 'var(--bg-card-border)' }} />
      </div>

      {/* Fields */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <TextField.Root>
          <TextField.Label>Email</TextField.Label>
          <TextField.Control type="email" placeholder="you@example.com" />
        </TextField.Root>
        <TextField.Root>
          <TextField.Label>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>
              Password
              <a
                href="#"
                style={{
                  color: 'var(--accent)',
                  fontWeight: 500,
                  textDecoration: 'none',
                  fontSize: '0.8125rem',
                }}
              >
                Forgot password?
              </a>
            </span>
          </TextField.Label>
          <TextField.Control type="password" placeholder="••••••••" />
        </TextField.Root>

        <Button.Root>
          <Button.Text>Sign in</Button.Text>
        </Button.Root>
      </div>

      {/* Footer */}
      <div
        style={{
          marginTop: 18,
          textAlign: 'center',
          fontSize: '0.8125rem',
          color: 'var(--text-muted)',
        }}
      >
        Don&apos;t have an account?{' '}
        <a href="#" style={{ color: 'var(--accent)', fontWeight: 500, textDecoration: 'none' }}>
          Sign up
        </a>
      </div>
    </div>
  </div>
);

// ─── Scenarios registry ─────────────────────────────────────────────────────

interface Scenario {
  prompt: string;
  label: string;
  component: FC;
  fullBleed?: boolean;
}

const SCENARIOS: Scenario[] = [
  {
    prompt:
      'Build a SaaS analytics dashboard with sidebar navigation, KPI cards and transactions table',
    label: 'Dashboard',
    component: Dashboard,
    fullBleed: true,
  },
  {
    prompt: 'Create a user management page with filtering and bulk actions',
    label: 'User Management',
    component: UserManagement,
  },
  {
    prompt: 'Build an account settings page with profile and notification preferences',
    label: 'Account Settings',
    component: AccountSettings,
  },
  {
    prompt:
      'Create a login page with social auth buttons, email/password form, and a branded cover panel',
    label: 'Login',
    component: LoginForm,
    fullBleed: true,
  },
];

// ─── HeroDemo ───────────────────────────────────────────────────────────────

export const HeroDemo: FC = () => {
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(true);

  const goTo = useCallback((index: number) => {
    setVisible(false);
    setTimeout(() => {
      setActive(index);
      setVisible(true);
    }, 220);
  }, []);

  const next = useCallback(() => {
    goTo((active + 1) % SCENARIOS.length);
  }, [active, goTo]);

  const prev = useCallback(() => {
    goTo((active - 1 + SCENARIOS.length) % SCENARIOS.length);
  }, [active, goTo]);

  const ActiveScene = SCENARIOS[active].component;

  return (
    <div className="hero-demo">
      {/* Browser chrome */}
      <div className="hero-demo__chrome">
        <span className="hero-demo__chrome-dot" />
        <span className="hero-demo__chrome-dot" />
        <span className="hero-demo__chrome-dot" />
      </div>

      {/* Content area */}
      <div
        className="hero-demo__content"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 0.22s ease',
          padding: SCENARIOS[active].fullBleed ? 0 : undefined,
        }}
      >
        <div key={active} className="hero-demo__scene">
          <ActiveScene />
        </div>
      </div>

      {/* Prompt slider */}
      <div className="hero-demo__slider">
        <div className="hero-demo__slider-prompt">
          <span className="hero-demo__slider-label">Agent prompt</span>
          <span className="hero-demo__slider-text">{SCENARIOS[active].prompt}</span>
        </div>
        <div className="hero-demo__slider-controls">
          <div className="hero-demo__slider-dots">
            {SCENARIOS.map((_, i) => (
              <button
                key={i}
                className={[
                  'hero-demo__slider-dot',
                  i === active ? 'hero-demo__slider-dot_active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => goTo(i)}
                aria-label={`Go to scenario ${i + 1}`}
              />
            ))}
          </div>
          <div className="hero-demo__slider-arrows">
            <button
              className="hero-demo__slider-arrow"
              onClick={prev}
              aria-label="Previous scenario"
            >
              ‹
            </button>
            <button className="hero-demo__slider-arrow" onClick={next} aria-label="Next scenario">
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
