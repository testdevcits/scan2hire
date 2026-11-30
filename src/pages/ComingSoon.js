import Header from "../components/Header";
import Footer from "../components/Footer";

const ComingSoon = () => (
  <div className="flex min-h-screen flex-col bg-light font-montserrat text-systemText dark:bg-dark">
    <Header />
    <main className="flex flex-1 items-center justify-center px-6 py-20 text-center">
      <section className="max-w-lg rounded-2xl bg-white p-10 shadow-md dark:bg-gray-800">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#fff0ed] text-3xl text-[#f84525]">⏳</div>
        <h1 className="mb-3 text-3xl font-bold">Coming Soon</h1>
        <p className="text-gray-600 dark:text-gray-300">This QR form is temporarily unavailable. Please check back soon.</p>
      </section>
    </main>
    <Footer />
  </div>
);

export default ComingSoon;
