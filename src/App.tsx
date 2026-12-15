function App() {
  return (
    <main className="min-h-screen bg-slate-950 flex items-center justify-center px-6">
      <div className="text-center">
        <h1 className="text-5xl md:text-7xl font-bold text-white">
          DataLens <span className="text-emerald-400">Ghana</span>
        </h1>

        <p className="mt-4 text-lg text-slate-400">
          Explore Ghana Through Data.
        </p>

        <button className="mt-8 rounded-xl bg-emerald-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-emerald-300">
          Explore Dashboard
        </button>
      </div>
    </main>
  )
}

export default App