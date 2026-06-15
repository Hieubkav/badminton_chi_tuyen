'use client';

import { ModuleConfigPage } from '@/components/modules/ModuleConfigPage';
import { matchesModule } from '@/lib/modules/configs/matches.config';

export default function MatchesModuleConfigPage() {
  return (
    <ModuleConfigPage config={matchesModule} />
  );
}
