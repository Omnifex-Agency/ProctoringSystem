'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShieldCheck, Facebook, Twitter, Instagram, Menu, X, ArrowRight } from 'lucide-react';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="fixed w-full z-50 top-0 start-0 border-b border-gray-200 bg-white/80 backdrop-blur-md">
      <div className="max-w-screen-xl flex flex-wrap items-center justify-between mx-auto p-4">
        {/* Logo */}
        <Link href="/" className="flex items-center space-x-3 rtl:space-x-reverse group">
          <div className="bg-black p-1.5 rounded-lg transition-transform group-hover:scale-110">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <span className="self-center text-2xl font-bold whitespace-nowrap tracking-tight">Proctor</span>
        </Link>

        {/* Mobile Toggle & CTA */}
        <div className="flex md:order-2 space-x-3 md:space-x-0 rtl:space-x-reverse">
          <Link
            href="/login"
            className="text-white bg-black hover:bg-gray-800 focus:ring-4 focus:ring-gray-300 font-medium rounded-lg text-sm px-4 py-2 text-center transition-all hover:shadow-lg"
          >
            Get started
          </Link>
          <button
            onClick={() => setIsOpen(!isOpen)}
            type="button"
            className="inline-flex items-center p-2 w-10 h-10 justify-center text-sm text-gray-500 rounded-lg md:hidden hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-200"
          >
            <span className="sr-only">Open main menu</span>
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Navigation Links */}
        <div className={`${isOpen ? 'block' : 'hidden'} items-center justify-between w-full md:flex md:w-auto md:order-1`}>
          <ul className="flex flex-col p-4 md:p-0 mt-4 font-medium border border-gray-100 rounded-lg bg-gray-50 md:space-x-8 rtl:space-x-reverse md:flex-row md:mt-0 md:border-0 md:bg-transparent">
            {['Home', 'About', 'Contact'].map((item) => (
              <li key={item}>
                <Link
                  href={item === 'Home' ? '/' : `/${item.toLowerCase()}`}
                  className="block py-2 px-3 text-gray-900 rounded hover:bg-gray-100 md:hover:bg-transparent md:hover:text-blue-700 md:p-0 transition-colors"
                >
                  {item}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>
  );
};

const Footer = () => (
  <footer className="bg-gray-50 py-12 px-4 border-t border-gray-200 mt-auto">
    <div className="max-w-screen-xl mx-auto">
      <div className="flex flex-col lg:flex-row justify-between gap-12">
        <div className="lg:w-1/3">
          <Link href="/" className="flex items-center space-x-3 mb-6">
            <div className="bg-black p-1.5 rounded-lg">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <span className="self-center text-2xl font-bold whitespace-nowrap text-gray-900">Proctor</span>
          </Link>
          <p className="text-gray-500 text-sm leading-relaxed">
            Ensuring integrity in online assessments through advanced AI technology.
            Trusted by institutions worldwide.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4 lg:w-2/3 text-sm">
          <div>
            <h3 className="uppercase font-bold text-gray-900 mb-4 tracking-wider text-xs">Features</h3>
            <ul className="space-y-2 text-gray-600">
              <li><Link href="#" className="hover:text-black transition-colors">Session Recording</Link></li>
              <li><Link href="#" className="hover:text-black transition-colors">Face Detection</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="uppercase font-bold text-gray-900 mb-4 tracking-wider text-xs">Social</h3>
            <div className="flex space-x-4">
              <Link href="#" aria-label="Facebook" className="text-gray-500 hover:text-black"><Facebook className="w-5 h-5" /></Link>
              <Link href="#" aria-label="Twitter" className="text-gray-500 hover:text-black"><Twitter className="w-5 h-5" /></Link>
              <Link href="#" aria-label="Instagram" className="text-gray-500 hover:text-black"><Instagram className="w-5 h-5" /></Link>
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-gray-200 mt-12 pt-8 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} Proctor System. All rights reserved.
      </div>
    </div>
  </footer>
);

export default function Home() {
  return (
    <div className="bg-white text-gray-900 flex flex-col min-h-screen font-sans pt-16">
      <Navbar />

      <main className="flex-grow">
        {/* Hero Section */}
        <section className="bg-white text-black py-20 lg:py-32 overflow-hidden">
          <div className="container flex flex-col justify-center p-6 mx-auto lg:flex-row lg:justify-between items-center gap-10">
            {/* Text Content */}
            <div className="flex flex-col justify-center text-center lg:text-left lg:w-1/2 space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
              <h1 className="text-5xl font-extrabold leading-tight sm:text-6xl lg:text-7xl tracking-tight">
                Automated <span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-500 to-black">Proctoring</span>
              </h1>
              <p className="text-xl text-gray-600 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                Our AI tracks candidate activity remotely. Eliminate cheating on online tests with enterprise-grade security.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link href="/login" className="inline-flex items-center justify-center px-8 py-4 text-lg font-semibold rounded-xl bg-black text-white hover:bg-gray-800 transition-all hover:scale-105 shadow-xl">
                  Get Started <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
                <Link href="/about" className="inline-flex items-center justify-center px-8 py-4 text-lg font-semibold border-2 border-gray-100 rounded-xl text-gray-900 hover:border-black transition-all">
                  Learn More
                </Link>
              </div>
            </div>

            {/* Image */}
            <div className="lg:w-1/2 relative">
              <div className="relative w-full h-[400px] lg:h-[500px]">
                <Image
                  src="https://cdn-media-assets.socratease.co/autoproctor/marketing/landing-page/hero-section/ap-hero.svg"
                  alt="Proctoring Dashboard Illustration"
                  fill
                  className="object-contain"
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        {/* Feature Section 1 */}
        <section className="bg-gray-50 py-24">
          <div className="container flex flex-col lg:flex-row items-center gap-16 mx-auto px-6">
            <div className="lg:w-1/2 flex justify-center">
              <div className="relative w-full max-w-lg h-[300px] rounded-2xl overflow-hidden shadow-2xl">
                <Image
                  src="https://miro.medium.com/v2/da:true/resize:fit:708/1*Aeo7lJV883FZlFhX1LefLw.gif"
                  alt="Head Pose Estimation Demo"
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            </div>
            <div className="lg:w-1/2 space-y-6">
              <div className="inline-block px-3 py-1 text-xs font-bold text-blue-600 bg-blue-100 rounded-full uppercase tracking-wider">
                AI Powered
              </div>
              <h2 className="text-4xl font-bold text-gray-900">Head Pose Estimation</h2>
              <p className="text-lg text-gray-600 leading-relaxed">
                Proctor determines the <span className="font-semibold text-black">direction of focus</span>.
                Using advanced computer vision, we detect if a user looks away from the screen repeatedly, automatically flagging potential integrity violations.
              </p>
            </div>
          </div>
        </section>

        {/* Feature Section 2 (Person Detection) */}
        <section className="bg-white py-24">
          <div className="container flex flex-col lg:flex-row-reverse items-center gap-16 mx-auto px-6">
            <div className="lg:w-1/2 flex justify-center">
              <div className="relative w-full max-w-lg h-[300px] rounded-2xl overflow-hidden shadow-2xl">
                <Image
                  src="https://user-images.githubusercontent.com/31520343/93664871-3375f900-fa9d-11ea-96b6-d242207914de.gif"
                  alt="Person Detection Demo"
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            </div>
            <div className="lg:w-1/2 space-y-6">
              <div className="inline-block px-3 py-1 text-xs font-bold text-orange-600 bg-orange-100 rounded-full uppercase tracking-wider">
                Security
              </div>
              <h2 className="text-4xl font-bold text-gray-900">Multiple Person Detection</h2>
              <p className="text-lg text-gray-600 leading-relaxed">
                Our Object Detection API counts the number of people in the frame in real-time.
                If <span className="font-semibold text-black">more than one person</span> is detected, or if no one is present, the system raises an instant violation flag.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
