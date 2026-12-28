//@library
#include <cmath>
#include <vector>
#include <Eigen/Dense>   // a library you install
//@end
#include <algorithm>
#include <cstdio>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <numeric>
#include <stdexcept>
#include <string>
#include <utility>
//@function
double area(double d, int n = 1)
{
    return n * 3.14159 * d * d / 4;
}
//@two
std::pair<double, double> limits(const std::vector<double>& u)
{
    auto [a, b] = std::minmax_element(u.begin(), u.end());
    return {*a, *b};
}
//@end
int main()
{
    auto [lo, hi] = limits({3, 1, 4});
    //@struct
    struct Gas { double gamma, R; };

    Gas air{1.4, 287.0};
    std::cout << air.gamma << "\n";
    //@variables
    int n = 4;
    double mach = 6.0;
    bool hot = true;
    //@text
    std::string name = "cone";
    std::string label = name + "-01";
    //@print
    std::cout << std::fixed << std::setprecision(2)
              << "M = " << mach << ", n = " << n << "\n";
    //@if
    std::string flow;
    if (mach > 5) {
        flow = "hypersonic";
    } else if (mach > 1) {
        flow = "supersonic";
    } else {
        flow = "subsonic";
    }
    //@for
    int total = 0;
    for (int i = 0; i < n; ++i) {   // 0, 1, 2, 3
        total += i;
    }
    //@while
    double r = 1.0;
    while (r > 1e-3) {
        r = r / 2;
    }
    //@logic
    bool ok = mach > 5 && !(n == 3 || n != 4);
    //@power
    double p = std::pow(mach, 3);
    double s = std::sqrt(mach);
    //@divide
    int q = 7 / 2;           // 3
    int m = 7 % 2;           // 1
    double h = 7.0 / 2;      // 3.5
    //@array
    std::vector<double> u{1, 2, 3, 4};
    //@zeros
    std::vector<double> z(4);
    //@ends
    double first = u.front();       // or u[0]
    double last = u.back();
    //@slice
    std::vector<double> part(u.begin(), u.begin() + 3);
    //@length
    auto k = u.size();
    //@each
    std::vector<double> v, w;
    for (double x : u) {
        v.push_back(2 * x + 1);
        w.push_back(x * x);
    }
    //@append
    u.push_back(5.0);
    //@matrix
    Eigen::MatrixXd A = Eigen::MatrixXd::Zero(2, 3);
    A(0, 1) = 5.0;           // row 1, column 2
    //@solve
    Eigen::Matrix2d B{{2, 0}, {0, 4}};
    Eigen::Vector2d x = B.lu().solve(Eigen::Vector2d{2, 8});
    //@file
    std::ofstream f("out.txt");
    f << mach << "\n";       // closed at the end of the block
    //@error
    if (mach <= 0) {
        throw std::invalid_argument("Mach must be positive");
    }
    //@comment
    // one line
    /* several
       lines */
    //@end
    auto sum = [](const std::vector<double>& a) { return std::accumulate(a.begin(), a.end(), 0.0); };
    if (!hot || h != 3.5) return 2;
    std::printf("CHECK"); for (double t : {area(2), lo, hi, air.gamma, (double)total, (double)ok, p, s, (double)q, (double)m, first, last, sum(part), (double)k, sum(v), sum(w), (double)u.size(), A.sum(), x(0), x(1), sum(z)}) std::printf(" %.3f", t); std::printf(" %s %s\n", label.c_str(), flow.c_str());
}
