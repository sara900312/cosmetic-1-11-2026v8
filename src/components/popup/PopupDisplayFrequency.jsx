import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, RotateCw, Eye } from 'lucide-react';

export const PopupDisplayFrequency = ({ value = 'always', onChange }) => {
  const options = [
    {
      id: 'always',
      title: 'Show Every Time',
      description: 'Display the popup on every visit',
      icon: Eye,
      details: 'The popup will appear each time a customer visits and the scheduled time is active.',
    },
    {
      id: 'once_per_customer',
      title: 'Show Once Per Customer',
      description: 'Display the popup only once per customer',
      icon: RotateCw,
      details: 'The popup will appear only once per customer (tracked by session/browser).',
    },
  ];

  return (
    <Card className="shadow-card">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Eye className="h-5 w-5 text-primary" />
          Display Frequency
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Choose how often the popup should be displayed to customers
        </p>

        <div className="grid gap-3">
          {options.map((option) => {
            const Icon = option.icon;
            const isSelected = value === option.id;

            return (
              <button
                key={option.id}
                onClick={() => onChange(option.id)}
                className={`p-4 rounded-lg border-2 transition-all text-left ${
                  isSelected
                    ? 'border-primary bg-primary/5'
                    : 'border-input bg-card hover:bg-muted/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`p-2 rounded-lg flex-shrink-0 ${
                      isSelected
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{option.title}</h3>
                      {isSelected && (
                        <div className="w-2 h-2 rounded-full bg-primary" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {option.description}
                    </p>
                    <p className="text-xs text-muted-foreground pt-1">
                      {option.details}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 flex gap-2">
          <AlertCircle className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-blue-700">
            <p className="font-medium mb-1">How it works:</p>
            <ul className="list-disc list-inside space-y-0.5">
              <li>"Show Every Time" - No restrictions, popup appears on every page visit</li>
              <li>"Show Once Per Customer" - Uses local storage to track if customer has seen it</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
