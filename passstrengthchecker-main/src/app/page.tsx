"use client";

import { useCallback, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Eye, EyeOff, Copy, Check, RefreshCw, Sparkles, X } from "lucide-react";

function analyzePassword(pw: string) {
  const hasLower = /[a-z]/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  const hasNumber = /[0-9]/.test(pw);
  const hasSymbol = /[^a-zA-Z0-9]/.test(pw);

  let pool = 0;
  if (hasLower) pool += 26;
  if (hasUpper) pool += 26;
  if (hasNumber) pool += 10;
  if (hasSymbol) pool += 33;
  if (pool === 0) pool = 1;

  let entropy = pw.length * Math.log2(pool);

  const repeats = /(.)\1{2,}/.test(pw);
  const sequential = /(0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|qwer|asdf|zxcv|password|letmein|qwerty|admin)/i.test(
    pw
  );
  if (repeats) entropy -= 10;
  if (sequential) entropy -= 15;
  if (pw.length <= 4) entropy -= 10;

  entropy = Math.max(0, entropy);

  const guesses = Math.pow(2, entropy) / 2;
  const rate = 1e10;
  const seconds = guesses / rate;

  let score = 0;
  if (entropy >= 80) score = 100;
  else if (entropy >= 60) score = 80;
  else if (entropy >= 40) score = 60;
  else if (entropy >= 25) score = 40;
  else if (entropy >= 15) score = 20;
  else score = 10;

  const variety = [hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;
  score = Math.min(100, Math.max(0, score + (variety - 1) * 5 + Math.min(20, pw.length)));

  const year = 60 * 60 * 24 * 365;
  let strength: "Very Weak" | "Weak" | "Medium" | "Strong" | "Very Strong";
  if (seconds < 10) strength = "Very Weak";
  else if (seconds < 3600) strength = "Weak";
  else if (seconds < 86400) strength = "Medium";
  else if (seconds < 100 * year) strength = "Strong";
  else strength = "Very Strong";

  return { hasLower, hasUpper, hasNumber, hasSymbol, pool, entropy, seconds, score, strength };
}

function humanizeSeconds(seconds: number) {
  if (!isFinite(seconds) || seconds <= 0) return "instantly";
  const units: [number, string][] = [
    [1, "second"],
    [60, "minute"],
    [60 * 60, "hour"],
    [60 * 60 * 24, "day"],
    [60 * 60 * 24 * 30, "month"],
    [60 * 60 * 24 * 365, "year"],
    [60 * 60 * 24 * 365 * 100, "century"],
    [60 * 60 * 24 * 365 * 1000, "millennium"],
  ];
  let label = "second";
  for (let i = units.length - 1; i >= 0; i--) {
    if (seconds >= units[i][0]) {
      label = units[i][1];
      const value = Math.floor(seconds / units[i][0]);
      return `${value} ${label}${value !== 1 ? "s" : ""}`;
    }
  }
  const rounded = Math.max(1, Math.floor(seconds));
  return `${rounded} second${rounded !== 1 ? "s" : ""}`;
}

function getColorByStrength(strength: string) {
  switch (strength) {
    case "Very Weak":
      return { bar: "bg-red-500", text: "text-red-600", ring: "ring-red-500/30" };
    case "Weak":
      return { bar: "bg-orange-500", text: "text-orange-600", ring: "ring-orange-500/30" };
    case "Medium":
      return { bar: "bg-amber-500", text: "text-amber-600", ring: "ring-amber-500/30" };
    case "Strong":
      return { bar: "bg-green-500", text: "text-green-600", ring: "ring-green-500/30" };
    case "Very Strong":
      return { bar: "bg-emerald-500", text: "text-emerald-600", ring: "ring-emerald-500/30" };
    default:
      return { bar: "bg-gray-300", text: "text-gray-600", ring: "" };
  }
}

export default function Home() {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);

  const analysis = useMemo(() => analyzePassword(password), [password]);
  const color = useMemo(() => getColorByStrength(analysis.strength), [analysis.strength]);
  const funny = useMemo(() => {
    switch (analysis.strength) {
      case "Very Weak":
        return "haha, very easy to crack 😅";
      case "Weak":
        return "hmm... hackers stretching their fingers 🧑‍💻";
      case "Medium":
        return "not bad, makes them sweat a bit 😤";
      case "Strong":
        return "nice, hackers will need snacks for this 🍿";
      case "Very Strong":
        return "haha, it takes hackers an eternity ⏳";
      default:
        return "";
    }
  }, [analysis.strength]);

  const onCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {}
  }, [password]);

  const onGenerate = useCallback(() => {
    const length = 16;
    const lower = "abcdefghijklmnopqrstuvwxyz";
    const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const numbers = "0123456789";
    const symbols = "!@#$%^&*()_+[]{}|;:,.<>?/~-=";
    const pool = lower + upper + numbers + symbols;
    let pw = "";
    for (let i = 0; i < length; i++) {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      pw += pool[a[0] % pool.length];
    }
    const ensureSets = [lower, upper, numbers, symbols];
    ensureSets.forEach((set) => {
      if (!new RegExp("[" + set.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&") + "]").test(pw)) {
        const ai = new Uint32Array(1);
        crypto.getRandomValues(ai);
        const pos = ai[0] % pw.length;
        const bi = new Uint32Array(1);
        crypto.getRandomValues(bi);
        const char = set[bi[0] % set.length];
        pw = pw.substring(0, pos) + char + pw.substring(pos + 1);
      }
    });
    setPassword(pw);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/50">
      <main className="mx-auto max-w-2xl px-6 py-10">
        <div className="mb-6 text-center">
          <h1 className="text-4xl font-black">PASSWISE</h1>
        </div>

        <div className="space-y-6">
          <Card className={`ring-1 ${color.ring}`}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-bold">
                <Sparkles className="h-5 w-5 text-primary" />
                Check
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Type password..."
                  className="flex-1 font-bold"
                />
                <Button variant="secondary" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
                <Button variant="secondary" onClick={onCopy} disabled={!password} aria-label="Copy password">
                  {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className={`font-bold ${color.text}`}>{analysis.strength}</div>
                  <div className="text-muted-foreground font-bold">Score {Math.round(analysis.score)} / 100</div>
                </div>
                <div className="relative h-3 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`absolute left-0 top-0 h-full rounded-full ${color.bar}`}
                    style={{ width: `${Math.max(5, Math.min(100, analysis.score))}%` }}
                  />
                </div>
                <div className="text-xs text-muted-foreground">
                  Crack time: <span className="font-bold text-foreground">{humanizeSeconds(analysis.seconds)}</span>
                </div>
                <div className="text-xs font-bold text-foreground">{funny}</div>
              </div>

              <div className="pt-1 space-y-1 text-xs">
                <div className="flex items-center gap-2">
                  {analysis.hasLower ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <X className="h-4 w-4 text-red-500" />
                  )}
                  <span className="font-bold">a-z {analysis.hasLower ? "used" : "missing"}</span>
                </div>
                <div className="flex items-center gap-2">
                  {analysis.hasUpper ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <X className="h-4 w-4 text-red-500" />
                  )}
                  <span className="font-bold">A-Z {analysis.hasUpper ? "used" : "missing"}</span>
                </div>
                <div className="flex items-center gap-2">
                  {analysis.hasNumber ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <X className="h-4 w-4 text-red-500" />
                  )}
                  <span className="font-bold">0-9 {analysis.hasNumber ? "used" : "missing"}</span>
                </div>
                <div className="flex items-center gap-2">
                  {analysis.hasSymbol ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <X className="h-4 w-4 text-red-500" />
                  )}
                  <span className="font-bold">@#$ {analysis.hasSymbol ? "used" : "missing"}</span>
                </div>
                <div className="flex items-center gap-2">
                  {password.length >= 12 ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <X className="h-4 w-4 text-red-500" />
                  )}
                  <span className="font-bold">{password.length >= 12 ? "12+ chars good" : "too short (<12)"}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-bold">
                <RefreshCw className="h-5 w-5 text-primary" />
                Generate
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Button onClick={onGenerate} className="gap-2 font-bold">
                  <Sparkles className="h-4 w-4" /> Generate
                </Button>
                <Button variant="secondary" onClick={() => setPassword("")}>Clear</Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <footer className="mt-8 text-center text-xs text-muted-foreground">
          <div className="font-bold text-foreground">MADE BY :- CODEBLOODED</div>
        </footer>
      </main>
    </div>
  );
}