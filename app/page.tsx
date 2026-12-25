import Calculator from '@/components/Calculator';
import SavedSimulations from '@/components/SavedSimulations';

export default function Page() {
  return (
    <>
      <SavedSimulations />
      <main className="site-main"><Calculator /></main>
    </>
  );
}
