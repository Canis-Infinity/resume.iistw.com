import Resume from '@/components/resume';
import { getWorks } from '@/lib/works.mjs';
import { getResume } from '@/lib/resume.mjs';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const profile = await getResume();
  let works = [],
    error = false;
  try {
    works = await getWorks();
  } catch {
    error = true;
  }
  return <Resume data={profile} works={works} worksError={error} />;
}
