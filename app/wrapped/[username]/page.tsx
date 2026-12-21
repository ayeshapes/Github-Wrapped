'use client';

import { use } from 'react';
import { ReplayFlow } from '@/components/states/replay-flow';

export default function WrappedPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  return <ReplayFlow key={username} username={username} />;
}
