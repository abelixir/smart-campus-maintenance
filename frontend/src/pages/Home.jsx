import { Link } from 'react-router-dom';

function Home() {
  return (
    <div className="w-full px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-slate-50 via-white to-blue-50/60 px-6 py-14 sm:px-10 lg:px-16 lg:py-20">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-700">
            CampusCare
          </div>

          <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-black leading-[1.05] tracking-[-0.04em] text-slate-900 sm:text-5xl lg:text-6xl">
            Priority-Aware Smart Campus Maintenance
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
            A centralized system for reporting maintenance issues, prioritizing work orders, and assigning technicians based on skill, availability, and workload.
          </p>

          <div className="mt-10 flex justify-center">
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-3.5 text-base font-semibold text-white shadow-[0_16px_40px_rgba(37,99,235,0.28)] transition hover:-translate-y-0.5"
            >
              Login to System
            </Link>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-3 text-left">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-semibold text-slate-900">Report Issues</h3>
              <p className="mt-2 text-sm text-slate-600">
                Students and staff can submit maintenance requests with details and photos.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-semibold text-slate-900">Smart Priority</h3>
              <p className="mt-2 text-sm text-slate-600">
                Work orders are ranked using severity, safety risk, affected people, and waiting time.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-semibold text-slate-900">Technician Assignment</h3>
              <p className="mt-2 text-sm text-slate-600">
                The system recommends the most suitable available technician based on skills and workload.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;