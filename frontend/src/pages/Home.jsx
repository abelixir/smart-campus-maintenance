import { Link } from 'react-router-dom';

function Home() {
  return (
    <div className="w-full px-3 py-8 sm:px-5 lg:px-6 lg:py-12">
      {/* Main Card - stretched wider */}
      <div className="relative w-full overflow-hidden rounded-[28px] bg-gradient-to-br from-slate-50 via-white to-blue-50/70 px-6 py-14 sm:px-10 lg:px-16 lg:py-20 shadow-[0_20px_50px_rgba(15,23,42,0.06)]">
        
        <div className="mx-auto max-w-7xl text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-700">
            CampusCare
          </div>

          {/* Heading */}
          <h1 className="mx-auto mt-6 max-w-5xl text-4xl font-black leading-[1.05] tracking-[-0.04em] text-slate-900 sm:text-5xl lg:text-6xl">
            Priority-Aware Smart Campus Maintenance
          </h1>

          {/* Description */}
          <p className="mx-auto mt-6 max-w-3xl text-base leading-7 text-slate-600 sm:text-lg">
            A centralized system for reporting maintenance issues, prioritizing work orders, 
            and assigning technicians based on skill, availability, and workload.
          </p>

          {/* Single Login Button */}
          <div className="mt-10 flex justify-center">
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-3.5 text-base font-semibold text-white shadow-[0_16px_40px_rgba(37,99,235,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_20px_45px_rgba(37,99,235,0.35)]"
            >
              Login to System
            </Link>
          </div>

          {/* Feature Cards */}
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-left shadow-sm transition hover:shadow-md">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-slate-900">Report Issues</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Students and staff can quickly submit maintenance requests with details and optional photos.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-left shadow-sm transition hover:shadow-md">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-slate-900">Smart Priority</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Work orders are ranked using severity, safety risk, number of affected people, and waiting time.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-left shadow-sm transition hover:shadow-md sm:col-span-2 lg:col-span-1">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-slate-900">Technician Assignment</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                The system recommends the most suitable available technician based on skills and current workload.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;