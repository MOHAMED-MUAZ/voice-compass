import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVoice } from '@/hooks/useVoice';
import { VoiceIndicator } from '@/components/VoiceIndicator';
import { VoiceButton } from '@/components/VoiceButton';
import { SkipLink } from '@/components/SkipLink';
import { playTone } from '@/components/AudioFeedback';
import { Mic, LogIn, UserPlus, HelpCircle, Eye, EyeOff } from 'lucide-react';

type AuthMode = 'welcome' | 'login' | 'register' | 'help';

export const Login = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>('welcome');
  const [pin, setPin] = useState('');
  const [username, setUsername] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasSpokenWelcome, setHasSpokenWelcome] = useState(false);

  const { 
    isListening, 
    isSpeaking, 
    transcript, 
    lastResult,
    startListening, 
    stopListening, 
    speak, 
    isSupported,
    clearTranscript 
  } = useVoice({ continuous: false });

  // Welcome message on mount
  useEffect(() => {
    if (!hasSpokenWelcome && isSupported) {
      const timer = setTimeout(() => {
        speak('Welcome to your AI Teacher and Opportunity Guide. Say Login, Register, or Help.');
        playTone('start');
        setHasSpokenWelcome(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [hasSpokenWelcome, isSupported, speak]);

  // Process voice commands when we get a final result
  useEffect(() => {
    if (!lastResult) return;

    const command = lastResult.toLowerCase().trim();
    console.log('Processing command:', command, 'Mode:', mode);
    
    playTone('notification');
    
    // Navigation commands work in any mode
    if (command.includes('login') || command.includes('log in')) {
      handleModeChange('login');
      clearTranscript();
      return;
    }
    
    if (command.includes('register') || command.includes('sign up') || command.includes('signup')) {
      handleModeChange('register');
      clearTranscript();
      return;
    }
    
    if (command.includes('help')) {
      handleModeChange('help');
      clearTranscript();
      return;
    }
    
    if (command.includes('go back') || command.includes('back') || command.includes('cancel')) {
      handleModeChange('welcome');
      clearTranscript();
      return;
    }

    if (command.includes('submit') || command.includes('confirm') || command.includes('done')) {
      handleSubmit();
      clearTranscript();
      return;
    }

    // Handle username and pin input in login/register mode
    if (mode === 'login' || mode === 'register') {
      // Convert spoken numbers to digits
      const numberWords: Record<string, string> = {
        'zero': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4',
        'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9',
        'oh': '0', 'to': '2', 'too': '2', 'for': '4', 'ate': '8'
      };

      let processedCommand = command;
      Object.entries(numberWords).forEach(([word, digit]) => {
        processedCommand = processedCommand.replace(new RegExp(`\\b${word}\\b`, 'gi'), digit);
      });

      // Extract only digits
      const numbers = processedCommand.replace(/\D/g, '');
      
      if (numbers.length > 0) {
        // This is PIN input
        const newPin = pin + numbers;
        setPin(newPin.slice(0, 6)); // Max 6 digits
        const spokenNumbers = numbers.split('').join(' ');
        speak(`Added ${spokenNumbers} to your pin. Your pin now has ${Math.min(newPin.length, 6)} digits.`);
      } else if (command.length >= 2 && !username) {
        // This is username input (only if no username set yet)
        const cleanUsername = command.replace(/[^a-zA-Z0-9]/g, '');
        if (cleanUsername.length >= 2) {
          setUsername(cleanUsername);
          speak(`Username set to ${cleanUsername}. Now say your pin numbers, like one two three four.`);
        }
      } else if (command.length >= 2 && username) {
        // Already have username, might be trying to change it
        speak(`Your username is ${username}. Say numbers for your pin, or say clear to start over.`);
      }
    }
    
    clearTranscript();
  }, [lastResult, mode, pin, username]);

  const handleSubmit = async () => {
    if (!username || pin.length < 4) {
      setError('Please provide username and at least 4-digit pin');
      speak('Error. Please provide username and at least 4 digit pin.');
      playTone('error');
      return;
    }

    setIsProcessing(true);
    speak('Processing your request. Please wait.');
    
    // Simulate auth delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    playTone('success');
    speak('Login successful! Welcome to your dashboard.');
    
    setTimeout(() => {
      navigate('/dashboard');
    }, 1500);
  };

  const handleModeChange = (newMode: AuthMode) => {
    playTone('click');
    setMode(newMode);
    setError('');
    
    if (newMode === 'welcome') {
      setPin('');
      setUsername('');
    }

    const messages: Record<AuthMode, string> = {
      welcome: 'Welcome screen. Say Login, Register, or Help.',
      login: 'Login mode. Please say your username first, then say your pin numbers.',
      register: 'Register mode. Please say your desired username, then say your pin numbers.',
      help: 'Help mode. Available commands are: Login, Register, Go back. In the form, say your username, then say numbers for your pin.',
    };
    speak(messages[newMode]);
  };

  const handleClearForm = () => {
    setPin('');
    setUsername('');
    setError('');
    speak('Form cleared. Say your username.');
    playTone('notification');
  };

  const voiceStatus = isListening ? 'listening' : isSpeaking ? 'speaking' : 'idle';

  return (
    <div className="min-h-screen bg-gradient-hero flex flex-col">
      <SkipLink targetId="main-content" />
      
      {/* Header */}
      <header className="p-6" role="banner">
        <h1 className="text-accessible-xl font-bold text-foreground text-center">
          AI Teacher & Opportunity Guide
        </h1>
        <p className="text-accessible-base text-muted-foreground text-center mt-2">
          Voice-first learning for everyone
        </p>
      </header>

      {/* Main Content */}
      <main 
        id="main-content" 
        className="flex-1 flex flex-col items-center justify-center px-6 py-8"
        tabIndex={-1}
        role="main"
        aria-label="Login and registration"
      >
        {/* Voice Indicator */}
        <div className="mb-8">
          <VoiceIndicator status={voiceStatus} size="lg" />
        </div>

        {/* Status Text */}
        <div 
          className="text-center mb-8"
          role="status"
          aria-live="polite"
        >
          <p className="text-accessible-lg text-foreground font-medium">
            {isListening && 'Listening... Speak now'}
            {isSpeaking && 'Speaking...'}
            {!isListening && !isSpeaking && 'Tap microphone to speak'}
          </p>
          {transcript && isListening && (
            <p className="text-accessible-base text-accent mt-2">
              Heard: "{transcript}"
            </p>
          )}
        </div>

        {/* Welcome Mode */}
        {mode === 'welcome' && (
          <div className="w-full max-w-md space-y-4 fade-in">
            <p className="text-accessible-base text-muted-foreground text-center mb-8">
              Tap the microphone, then say a command
            </p>

            <VoiceButton
              icon={LogIn}
              variant="primary"
              size="lg"
              className="w-full"
              voiceCommand="Login"
              onClick={() => handleModeChange('login')}
            >
              Login
            </VoiceButton>

            <VoiceButton
              icon={UserPlus}
              variant="secondary"
              size="lg"
              className="w-full"
              voiceCommand="Register"
              onClick={() => handleModeChange('register')}
            >
              Register
            </VoiceButton>

            <VoiceButton
              icon={HelpCircle}
              variant="outline"
              size="lg"
              className="w-full"
              voiceCommand="Help"
              onClick={() => handleModeChange('help')}
            >
              Help
            </VoiceButton>
          </div>
        )}

        {/* Login/Register Form */}
        {(mode === 'login' || mode === 'register') && (
          <div className="w-full max-w-md space-y-6 fade-in">
            <div className="text-center mb-4">
              <h2 className="text-accessible-2xl font-bold text-foreground">
                {mode === 'login' ? 'Welcome Back' : 'Create Account'}
              </h2>
              <p className="text-accessible-base text-muted-foreground mt-2">
                Tap mic → Say username → Tap mic → Say PIN numbers
              </p>
            </div>

            {error && (
              <div 
                className="bg-destructive/20 border-2 border-destructive text-foreground p-4 rounded-xl text-accessible-base"
                role="alert"
              >
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label 
                  htmlFor="username" 
                  className="block text-accessible-base font-semibold text-foreground mb-2"
                >
                  Username {username && <span className="text-accent">✓</span>}
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-5 py-4 bg-input border-2 border-border rounded-xl text-accessible-lg text-foreground placeholder-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/30 transition-all"
                  placeholder="Say your name (e.g., 'Rahul')"
                  aria-describedby="username-help"
                />
                <p id="username-help" className="text-accessible-sm text-muted-foreground mt-1">
                  Tap mic, say your name clearly
                </p>
              </div>

              <div>
                <label 
                  htmlFor="pin" 
                  className="block text-accessible-base font-semibold text-foreground mb-2"
                >
                  Voice PIN ({pin.length}/4 minimum)
                </label>
                <div className="relative">
                  <input
                    id="pin"
                    type={showPin ? 'text' : 'password'}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    maxLength={6}
                    className="w-full px-5 py-4 bg-input border-2 border-border rounded-xl text-accessible-lg text-foreground placeholder-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/30 transition-all pr-14"
                    placeholder="Say 'one two three four'"
                    aria-describedby="pin-help"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                  >
                    {showPin ? <EyeOff size={24} /> : <Eye size={24} />}
                  </button>
                </div>
                <p id="pin-help" className="text-accessible-sm text-muted-foreground mt-1">
                  Tap mic, say numbers: "one two three four"
                </p>
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <VoiceButton
                variant="outline"
                size="md"
                className="flex-1"
                voiceCommand="Go back"
                onClick={() => handleModeChange('welcome')}
              >
                Back
              </VoiceButton>
              <button
                onClick={handleClearForm}
                className="px-4 py-3 bg-muted text-foreground rounded-xl text-accessible-base font-semibold hover:bg-muted/80 transition-colors"
              >
                Clear
              </button>
              <VoiceButton
                variant="primary"
                size="md"
                className="flex-1"
                voiceCommand="Submit"
                onClick={handleSubmit}
                disabled={isProcessing}
              >
                {isProcessing ? 'Processing...' : 'Submit'}
              </VoiceButton>
            </div>
          </div>
        )}

        {/* Help Mode */}
        {mode === 'help' && (
          <div className="w-full max-w-md space-y-6 fade-in">
            <h2 className="text-accessible-2xl font-bold text-foreground text-center">
              Voice Commands
            </h2>
            
            <div className="bg-card border-2 border-border rounded-2xl p-6 space-y-4">
              <div className="border-b border-border pb-4">
                <p className="text-accent font-bold text-accessible-base">Say "Login"</p>
                <p className="text-muted-foreground text-accessible-sm">Access your account</p>
              </div>
              <div className="border-b border-border pb-4">
                <p className="text-accent font-bold text-accessible-base">Say "Register"</p>
                <p className="text-muted-foreground text-accessible-sm">Create a new account</p>
              </div>
              <div className="border-b border-border pb-4">
                <p className="text-accent font-bold text-accessible-base">Say your name</p>
                <p className="text-muted-foreground text-accessible-sm">Sets your username (e.g., "Rahul")</p>
              </div>
              <div className="border-b border-border pb-4">
                <p className="text-accent font-bold text-accessible-base">Say numbers</p>
                <p className="text-muted-foreground text-accessible-sm">"one two three four" → PIN 1234</p>
              </div>
              <div className="border-b border-border pb-4">
                <p className="text-accent font-bold text-accessible-base">Say "Submit"</p>
                <p className="text-muted-foreground text-accessible-sm">Complete login or registration</p>
              </div>
              <div>
                <p className="text-accent font-bold text-accessible-base">Say "Go back"</p>
                <p className="text-muted-foreground text-accessible-sm">Return to previous screen</p>
              </div>
            </div>

            <VoiceButton
              variant="secondary"
              size="lg"
              className="w-full"
              voiceCommand="Go back"
              onClick={() => handleModeChange('welcome')}
            >
              Go Back
            </VoiceButton>
          </div>
        )}

        {/* Microphone Button */}
        {isSupported && (
          <div className="mt-8">
            <button
              onClick={isListening ? stopListening : startListening}
              disabled={isSpeaking}
              className={`
                w-20 h-20 rounded-full flex items-center justify-center
                transition-all duration-300
                ${isSpeaking 
                  ? 'bg-muted cursor-not-allowed opacity-50'
                  : isListening 
                    ? 'bg-voice-listening animate-voice-pulse shadow-glow' 
                    : 'bg-secondary hover:bg-primary hover:scale-105'
                }
              `}
              aria-label={isListening ? 'Stop listening' : isSpeaking ? 'Wait for speech to finish' : 'Start voice command'}
              aria-pressed={isListening}
            >
              <Mic size={32} className="text-foreground" />
            </button>
            <p className="text-accessible-sm text-muted-foreground text-center mt-3">
              {isSpeaking ? 'Wait...' : isListening ? 'Speak now!' : 'Tap to speak'}
            </p>
          </div>
        )}

        {!isSupported && (
          <div className="mt-8 p-4 bg-destructive/20 rounded-xl">
            <p className="text-accessible-base text-foreground text-center">
              Voice not supported in this browser. Please use Chrome or Edge.
            </p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="p-6 text-center" role="contentinfo">
        <p className="text-accessible-sm text-muted-foreground">
          Fully accessible • Voice-controlled • No vision required
        </p>
      </footer>
    </div>
  );
};
