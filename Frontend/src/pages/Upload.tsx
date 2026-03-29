import UploadSlip from "../components/UploadSlip";

export default function Upload() {
  return (
    <div className="space-y-6">
      <section className="surface-card page-enter rounded-3xl p-6 sm:p-8">
        <p className="text-xs uppercase tracking-[0.24em] text-cyan-200">Upload Center</p>
        <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Slip OCR Studio</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
          Upload a slip image, review OCR fields in the modal, and save validated data to your transaction feed.
        </p>
      </section>

      <UploadSlip />
    </div>
  );
}

