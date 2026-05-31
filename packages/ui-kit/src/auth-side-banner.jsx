/**
 * @param {{ variant?: "institute" | "classroom" }} props
 */
export default function AuthSideBanner({ variant = "institute" }) {
  const isClassroom = variant === "classroom";

  return (
    <div className="hidden lg:flex lg:w-[60%] bg-[#080808] justify-center items-center relative overflow-hidden">
      <div className="relative z-10 px-16 animate-fade-in-up delay-150">
        <div className="mb-10 text-left">
          <h2 className="text-4xl xl:text-5xl font-semibold text-white mb-6 leading-[1.15] tracking-tight">
            {isClassroom ? (
              <>
                Your classwork in <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-white/40">
                  one calm place.
                </span>
              </>
            ) : (
              <>
                Manage your institute with <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-white/40">
                  confidence.
                </span>
              </>
            )}
          </h2>
          <p className="text-white/50 text-lg leading-relaxed max-w-md font-light">
            {isClassroom
              ? "Assignments, materials, and updates from your institute—built for how teachers teach and students learn."
              : "Streamline operations, track student progress, and elevate the learning experience all in one unified platform."}
          </p>
        </div>

        <div className="mt-10 relative">
          <div className="absolute -left-2 -top-4 text-white/5 z-0">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
              <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
            </svg>
          </div>
          <div className="bg-white/[0.02] max-w-4xl border border-white/8 backdrop-blur-md p-7 rounded-2xl relative z-10 ">
            <p className="text-white/80 text-[17px] leading-relaxed mb-6 font-light">
              {isClassroom
                ? '"I see every assignment and announcement in one timeline—no more hunting through group chats."'
                : '"Lincly has completely transformed how we run our tuition center. We save over 15 hours a week on admin tasks and our batch management has never been easier."'}
            </p>
            <div className="flex items-center gap-4">
              <div>
                <h4 className="text-white font-medium text-sm">
                  {isClassroom ? "Meet Darji" : "Mayank Khatri"}
                </h4>
                <p className="text-xs text-white/35">
                  {isClassroom ? "Grade 12 student, MK Education" : "Director, MK Education"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex items-center gap-4 text-sm text-white/35 border-t border-white/5 pt-6">

          <p>
            {isClassroom ? (
              <>
                Built for <span className="text-white/60 font-medium">teachers & students</span>
              </>
            ) : (
              <>
                Trusted by <span className="text-white/60 font-medium">50+</span> institutes
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
