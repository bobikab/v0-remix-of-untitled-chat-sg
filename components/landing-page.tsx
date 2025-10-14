"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowRight, Sparkles, Zap, Shield, Users, Star, Play } from "lucide-react"

export function LandingPage() {
  const [email, setEmail] = useState("")

  const handleGetStarted = () => {
    // Handle get started action
    console.log("Get started clicked")
  }

  const handleWaitlist = () => {
    // Handle waitlist signup
    console.log("Waitlist signup:", email)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      {/* Hero Section with Liquid Glass Effect */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[#f5f5f7] bg-opacity-60 backdrop-blur-xl"></div>

        {/* Animated liquid blobs */}
        <div className="absolute top-20 left-20 w-72 h-72 bg-blue-200 rounded-full blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute top-40 right-20 w-96 h-96 bg-purple-200 rounded-full blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-20 left-1/2 w-80 h-80 bg-pink-200 rounded-full blur-3xl opacity-30 animate-blob animation-delay-4000"></div>

        <div className="relative z-10 container mx-auto px-6 py-24">
          <div className="text-center max-w-4xl mx-auto">
            {/* Logo */}
            <div className="w-24 h-24 rounded-[28px] bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center shadow-2xl mx-auto mb-8 relative overflow-hidden">
              <div className="absolute w-28 h-28 bg-gray-200 rounded-full blur-md opacity-60 animate-blob"></div>
              <div className="absolute w-24 h-24 bg-gray-300 rounded-full blur-md opacity-60 animate-blob animation-delay-2000"></div>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="48"
                height="48"
                viewBox="0 0 900 1085"
                className="relative z-10"
              >
                <path
                  fill="#333333"
                  d="M 422.496094 197.734375 L 475.082031 197.734375 C 470.230469 263.746094 452.144531 306.542969 420.816406 326.125 C 389.488281 345.703125 339.140625 357.917969 269.769531 362.765625 C 204.132812 367.988281 156.484375 387.476562 126.835938 421.226562 C 97.183594 454.976562 80.496094 514.75 76.765625 600.527344 L 85.714844 605 C 132.335938 530.78125 197.417969 493.675781 280.957031 493.675781 C 352.191406 493.675781 406.832031 515.867188 444.871094 560.246094 C 482.914062 604.625 501.933594 665.980469 501.933594 744.300781 C 501.933594 822.621094 479.835938 890.21875 435.640625 937.023438 C 391.445312 983.832031 329.628906 1007.234375 250.191406 1007.234375 C 170.75 1007.234375 106.976562 979.636719 68.933594 924.4375 C 30.890625 869.238281 11.871094 785.324219 11.871094 672.691406 C 11.871094 428.78125 91.3125 297.128906 250.191406 277.734375 C 312.472656 269.527344 354.523438 261.324219 376.34375 253.117188 C 398.160156 244.910156 413.542969 226.449219 422.496094 197.734375 Z M 256.902344 538.988281 C 256.898438 536.246094 297.449219 524.472656 331.683594 535.648438 C 399.960938 557.953125 448.484375 673.386719 421.890625 753.070312 C 380.800781 876.160156 159.761719 915.980469 155.371094 905.695312 C 150.15625 893.5 426.9375 757.554688 440.398438 778.515625 C 452.546875 797.433594 249.445312 942.921875 263.0625 963.039062 C 269.214844 972.128906 316.277344 950.6875 316.363281 950.960938 C 316.484375 951.316406 235.75 986.046875 227.601562 972.8125 C 216.277344 954.410156 373.488281 889.457031 396.765625 759.410156 C 408.65625 692.976562 382.195312 628.566406 312.71875 551.632812 C 284.25 537.753906 256.914062 541.242188 256.910156 538.992188 Z"
                />
                <path
                  fill="#333333"
                  d="M 695.132812 648.132812 C 694.570312 648.273438 690.777344 648.765625 686.699219 649.1875 C 654.371094 652.773438 623.027344 665.914062 596.742188 686.859375 C 589.289062 692.832031 575.445312 706.675781 569.121094 714.546875 C 550.074219 738.164062 538.265625 766.066406 533.417969 798.535156 C 532.292969 806.125 531.941406 811.746094 531.941406 823.132812 C 531.941406 849.769531 535.808594 868.886719 546.207031 893.484375 C 555.34375 915.132812 567.503906 932.769531 585.285156 949.992188 C 614.730469 978.664062 650.574219 994.617188 694.078125 998.414062 C 765.132812 1004.667969 828.175781 974.660156 863.246094 917.941406 C 870.625 905.925781 880.183594 885.191406 879.832031 881.886719 L 879.621094 880.0625 L 815.667969 880.0625 L 813.488281 883.574219 C 804.140625 898.261719 790.855469 912.953125 779.824219 920.613281 C 758.808594 935.160156 737.863281 941.765625 712.703125 941.765625 C 696.1875 941.695312 683.398438 939.097656 667.023438 932.28125 C 635.605469 919.277344 611.5 890.8125 602.714844 856.234375 C 601.730469 852.441406 600.957031 848.574219 600.957031 847.660156 L 600.957031 845.972656 L 744.613281 845.972656 C 870.765625 845.972656 888.40625 845.832031 889.320312 844.921875 C 892.34375 841.898438 892.203125 808.164062 889.039062 789.820312 C 881.238281 743.855469 853.476562 702.671875 812.152344 675.542969 C 805.335938 671.042969 786.007812 661.628906 778.066406 658.816406 C 756.347656 651.226562 734.703125 647.710938 710.246094 647.851562 C 702.511719 647.921875 695.695312 648.0625 695.132812 648.132812 Z M 727.816406 705.480469 C 769.703125 710.472656 803.507812 737.179688 818.335938 777.097656 C 821.21875 784.96875 824.03125 795.792969 823.398438 796.777344 C 822.835938 797.691406 601.941406 797.761719 601.378906 796.847656 C 600.675781 795.792969 604.894531 780.402344 607.984375 772.742188 C 622.675781 736.125 653.457031 712.089844 693.65625 705.761719 C 701.109375 704.640625 719.3125 704.429688 727.816406 705.480469 Z"
                />
              </svg>
            </div>

            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
              Build Beautiful Apps
              <br />
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                With AI Magic
              </span>
            </h1>

            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto leading-relaxed">
              Transform your ideas into stunning applications with our AI-powered development platform. No coding
              required, just pure creativity.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
              <Button
                onClick={handleGetStarted}
                className="bg-black hover:bg-gray-800 text-white px-8 py-4 text-lg rounded-full shadow-lg hover:shadow-xl transition-all duration-300"
              >
                Get Started Free
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>

              <Button
                variant="outline"
                className="bg-white bg-opacity-70 backdrop-blur-sm border-gray-300 px-8 py-4 text-lg rounded-full hover:bg-opacity-90 transition-all duration-300"
              >
                <Play className="mr-2 w-5 h-5" />
                Watch Demo
              </Button>
            </div>

            {/* Waitlist Signup */}
            <div className="bg-white bg-opacity-60 backdrop-blur-xl rounded-2xl p-6 max-w-md mx-auto shadow-lg">
              <p className="text-sm text-gray-600 mb-3">Join 10,000+ developers in early access</p>
              <div className="flex gap-2">
                <Input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 bg-white bg-opacity-70 border-gray-200"
                />
                <Button onClick={handleWaitlist} className="bg-blue-500 hover:bg-blue-600 text-white px-6">
                  Join
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Why Choose Our Platform?</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Experience the future of app development with cutting-edge AI technology
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-8 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl">
              <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">AI-Powered</h3>
              <p className="text-gray-600">
                Leverage advanced AI to generate code, designs, and complete applications from simple descriptions.
              </p>
            </div>

            <div className="text-center p-8 bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl">
              <div className="w-16 h-16 bg-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Zap className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Lightning Fast</h3>
              <p className="text-gray-600">
                Build and deploy applications in minutes, not months. Our platform handles the complexity for you.
              </p>
            </div>

            <div className="text-center p-8 bg-gradient-to-br from-green-50 to-teal-50 rounded-2xl">
              <div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Enterprise Ready</h3>
              <p className="text-gray-600">
                Built with security and scalability in mind. Perfect for teams and enterprise applications.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-6 text-center">
          <div className="flex items-center justify-center space-x-8 mb-8">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-gray-600" />
              <span className="text-gray-600">10,000+ Developers</span>
            </div>
            <div className="flex items-center space-x-2">
              <Star className="w-5 h-5 text-yellow-500" />
              <span className="text-gray-600">4.9/5 Rating</span>
            </div>
            <div className="flex items-center space-x-2">
              <Zap className="w-5 h-5 text-blue-500" />
              <span className="text-gray-600">1M+ Apps Built</span>
            </div>
          </div>

          <p className="text-gray-600 italic">
            "This platform has revolutionized how we build applications. What used to take weeks now takes hours."
          </p>
          <p className="text-sm text-gray-500 mt-2">- Sarah Chen, Lead Developer at TechCorp</p>
        </div>
      </section>
    </div>
  )
}
