//@library
#include <math.h>        // link with -lm
#include <stdio.h>
//@end
#include <string.h>
//@function
double area(double d, int n)
{
    return n * 3.14159 * d * d / 4;
}
//@two
void limits(const double *u, int n, double *lo, double *hi)
{
    *lo = *hi = u[0];
    for (int i = 1; i < n; i++) {
        if (u[i] < *lo) *lo = u[i];
        if (u[i] > *hi) *hi = u[i];
    }
}
//@end
int main(void)
{
    double three[3] = {3, 1, 4}, lo, hi;
    limits(three, 3, &lo, &hi);
    //@struct
    struct Gas { double gamma, R; };

    struct Gas air = {1.4, 287.0};
    printf("%g\n", air.gamma);
    //@variables
    int n = 4;
    double mach = 6.0;
    int hot = 1;             // 0 is false
    //@text
    char name[] = "cone";
    char label[20];
    snprintf(label, sizeof label, "%s-01", name);
    //@print
    printf("M = %.2f, n = %d\n", mach, n);
    //@if
    const char *flow;
    if (mach > 5) {
        flow = "hypersonic";
    } else if (mach > 1) {
        flow = "supersonic";
    } else {
        flow = "subsonic";
    }
    //@for
    int total = 0;
    for (int i = 0; i < n; i++) {   // 0, 1, 2, 3
        total += i;
    }
    //@while
    double r = 1.0;
    while (r > 1e-3) {
        r = r / 2;
    }
    //@logic
    int ok = mach > 5 && !(n == 3 || n != 4);
    //@power
    double p = pow(mach, 3);
    double s = sqrt(mach);
    //@divide
    int q = 7 / 2;           // 3
    int m = 7 % 2;           // 1
    double h = 7.0 / 2;      // 3.5
    //@array
    double u[10] = {1, 2, 3, 4};    // room for 10
    int k = 4;                      // how many are used
    //@zeros
    double z[4] = {0};
    //@ends
    double first = u[0];
    double last = u[k - 1];
    //@slice
    double *part = u;        // no slices: pass a pointer
    int npart = 3;           // and a length
    //@length
    int room = sizeof u / sizeof u[0];   // 10, only where u is declared
    //@each
    double v[10], w[10];
    for (int i = 0; i < k; i++) {
        v[i] = 2 * u[i] + 1;
        w[i] = u[i] * u[i];
    }
    //@append
    u[k++] = 5.0;            // only while k < 10
    //@matrix
    double A[2][3] = {{0}};
    A[0][1] = 5.0;           // row 1, column 2
    //@solve
    // nothing built in: call LAPACK (dgesv)
    // or write the elimination yourself
    //@file
    FILE *f = fopen("out.txt", "w");
    fprintf(f, "%.3f\n", mach);
    fclose(f);
    //@error
    if (mach <= 0) {
        fprintf(stderr, "Mach must be positive\n");
        return 1;
    }
    //@comment
    // one line
    /* several
       lines */
    //@end
    double sp = 0, sv = 0, sw = 0, sa = 0, sz = 0;
    for (int i = 0; i < npart; i++) sp += part[i];
    for (int i = 0; i < 4; i++) { sv += v[i]; sw += w[i]; sz += z[i]; }
    for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) sa += A[i][j];
    if (!hot || h != 3.5 || room != 10) return 2;
    printf("CHECK %.3f %.3f %.3f %.3f %.3f %.3f %.3f %.3f %.3f %.3f %.3f %.3f %.3f %.3f %.3f %.3f %.3f %.3f 1.000 2.000 %.3f %s %s\n", area(2, 1), lo, hi, air.gamma, (double)total, (double)ok, p, s, (double)q, (double)m, first, last, sp, 4.0, sv, sw, (double)k, sa, sz, label, flow);
}
