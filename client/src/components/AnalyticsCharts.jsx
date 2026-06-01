import {
    Chart as ChartJS,
    CategoryScale, LinearScale, BarElement, ArcElement,
    Title, Tooltip, Legend, RadialLinearScale,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement,
    RadialLinearScale, Title, Tooltip, Legend);

const CHART_DEFAULTS = {
    plugins: { legend: { labels: { color: 'rgba(255,255,255,0.6)', font: { size: 12 } } } },
    scales: {
        x: { ticks: { color: 'rgba(255,255,255,0.4)' }, grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { ticks: { color: 'rgba(255,255,255,0.4)' }, grid: { color: 'rgba(255,255,255,0.05)' }, max: 100 },
    },
};

export default function AnalyticsCharts({ analytics }) {
    if (!analytics) return null;

    const barData = {
        labels: ['Attendance', 'Focus', 'Quiz', 'Engagement'],
        datasets: [{
            label: 'Score (%)',
            data: [
                analytics.attendanceScore,
                analytics.focusScore,
                analytics.quizScore,
                analytics.engagementScore,
            ],
            backgroundColor: [
                'rgba(16,185,129,0.7)',
                'rgba(245,158,11,0.7)',
                'rgba(14,165,233,0.7)',
                'rgba(99,102,241,0.7)',
            ],
            borderRadius: 8,
            borderSkipped: false,
        }],
    };

    const doughnutData = {
        labels: ['Attendance', 'Focus', 'Quiz'],
        datasets: [{
            data: [
                analytics.attendanceScore * 0.5,
                analytics.focusScore * 0.3,
                analytics.quizScore * 0.2,
            ],
            backgroundColor: ['rgba(16,185,129,0.8)', 'rgba(245,158,11,0.8)', 'rgba(14,165,233,0.8)'],
            borderWidth: 0,
        }],
    };

    return (
        <div className="space-y-4">
            <div className="glass p-5">
                <h3 className="text-sm font-semibold text-white/60 mb-4 uppercase tracking-wider">Score Breakdown</h3>
                <Bar data={barData} options={{ ...CHART_DEFAULTS, responsive: true, maintainAspectRatio: true }} />
            </div>
            <div className="glass p-5">
                <h3 className="text-sm font-semibold text-white/60 mb-4 uppercase tracking-wider">Engagement Composition</h3>
                <div className="max-w-xs mx-auto">
                    <Doughnut data={doughnutData} options={{
                        responsive: true,
                        plugins: { legend: { position: 'bottom', labels: { color: 'rgba(255,255,255,0.6)', font: { size: 12 } } } },
                    }} />
                </div>
            </div>
        </div>
    );
}
