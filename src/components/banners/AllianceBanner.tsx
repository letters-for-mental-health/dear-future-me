import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import supabase from '../../supabase/client';
import { site } from '../../site';
import { track } from '../../lib/analytics';

const ALLIANCE_URL = 'https://ilmha.org';

// Site-wide strip above the nav. The student count is the sum of club member
// counts from the Alliance clubs sheet (synced daily into nlmha_clubs), read
// through the aggregate view nlmha_stats_public, the same number the Alliance site shows.
export function AllianceBanner() {
  const [students, setStudents] = useState<number | null>(null);

  useEffect(() => {
    if (!site.features.allianceBanner) return;
    track('banner_viewed', { banner: 'alliance' });
    supabase
      .from('nlmha_stats_public')
      .select('total_students')
      .single()
      .then(({ data }) => {
        if (data && data.total_students > 0) setStudents(data.total_students);
      });
  }, []);

  if (!site.features.allianceBanner) return null;

  return (
    <a
      href={ALLIANCE_URL}
      target="_blank"
      rel="noopener"
      onClick={() => track('banner_clicked', { banner: 'alliance' })}
      className="group block bg-[#3a5c42] text-[#F9F5ED] font-comfortaa text-[13px] sm:text-sm"
    >
      <div className="dfm-container flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 text-center">
        <span>
          <span className="font-bold">Now announcing LMHA:</span> the International Letters for
          Mental Health Alliance, led by Dear Future Me.
        </span>
        {students !== null && (
          <span className="rounded-full bg-[#F9F5ED]/15 px-2.5 py-0.5 tabular-nums">
            Current number of students: <span className="font-bold">{students.toLocaleString(site.locale)}</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1 font-bold underline-offset-2 group-hover:underline">
          Learn more <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </span>
      </div>
    </a>
  );
}
